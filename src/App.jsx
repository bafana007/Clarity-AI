import React, { useEffect, useMemo, useRef, useState } from "react";
import { auth, db } from "./firebase.js";
import { onAuthStateChanged, signOut as firebaseSignOut, updateProfile } from "firebase/auth";
import { ref, onValue, set } from "firebase/database";
import Landing from "./Landing.jsx";
import Login from "./Login.jsx";
import {
  Activity, ArrowDown, ArrowLeft, ArrowRight, AudioLines, Bell, Calendar, CalendarDays, Check,
  CheckCheck, ChevronDown, Circle, Clock3, Command, FileText, Filter, FolderKanban, Inbox, Image,
  LayoutDashboard, ListTodo, Menu, Mic, MoreHorizontal,
  Plus, Search, Send, Settings2, Sparkles, SquarePen, Sun, Target, Trash2,
  TrendingUp, User, X, Zap
} from "lucide-react";

const STORAGE_KEY = "clarity-workspace-v1";
const SETTINGS_KEY = `${STORAGE_KEY}:settings`;
const DEMO_DATA_VERSION = 4;
const emptyWorkspace = () => ({ notes: [], tasks: [] });
const getGreeting = (date) => {
  const hour = date.getHours();
  if (hour < 5 || hour >= 21) return "Good night";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
};
const defaultPreferences = (user = null) => ({
  displayName: user?.displayName || user?.email?.split("@")[0] || "Your workspace",
  theme: "dark",
  density: "comfortable",
  defaultProject: "General",
  defaultTaskFilter: "all",
  dueDateNotifications: true,
});
const todayISO = () => new Date().toISOString().slice(0, 10);
const seed = {
  notes: [
    {
      id: "demo-note-1",
      title: "Q3 launch planning",
      project: "Website refresh",
      content: "Need to confirm the launch date with the team. Draft the messaging for the announcement. Coordinate with design on the landing page. Review the pricing page before publishing.",
      summary: "The team is preparing a product launch and coordinating messaging, design, and final pricing review.",
      keyPoints: ["Confirm the launch date", "Draft announcement messaging", "Review the pricing page before publishing"],
      createdAt: new Date().toISOString(),
    },
    {
      id: "demo-note-2",
      title: "Client feedback recap",
      project: "Client work",
      content: "The client loved the new onboarding flow but wants a faster export. Send them a follow-up with timeline. Book a call to discuss the mobile app next steps.",
      summary: "The client responded positively to onboarding and requested a faster export. Follow up with a timeline and discuss mobile app next steps.",
      keyPoints: ["Client liked the new onboarding flow", "Client wants a faster export", "Discuss mobile app next steps"],
      createdAt: new Date().toISOString(),
    },
  ],
  tasks: [
    { id: "demo-task-1", title: "Confirm launch date with the team", noteId: "demo-note-1", owner: "You", dueDate: todayISO(), priority: "high", project: "Website refresh", status: "todo" },
    { id: "demo-task-2", title: "Draft announcement messaging", noteId: "demo-note-1", owner: "You", dueDate: todayISO(), priority: "medium", project: "Website refresh", status: "todo" },
    { id: "demo-task-3", title: "Review pricing page before publishing", noteId: "demo-note-1", owner: "You", dueDate: null, priority: "low", project: "Website refresh", status: "done" },
    { id: "demo-task-4", title: "Send client follow-up with timeline", noteId: "demo-note-2", owner: "You", dueDate: todayISO(), priority: "high", project: "Client work", status: "todo" },
  ],
};
const dateLabel = (value) => {
  if (!value) return "No date";
  const d = new Date(value + "T12:00:00");
  return d.toLocaleDateString("en", { day: "numeric", month: "short" });
};
const monthLabel = (d) => d.toLocaleDateString("en", { month: "long", year: "numeric" });
const daysInMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
const firstDayOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1).getDay();
const isToday = (d) => {
  const today = new Date();
  return d.toDateString() === today.toDateString();
};
const isSameDay = (a, b) => a.toDateString() === b.toDateString();
const shortenTitle = (title) => {
  if (!title) return "";
  const t = title.trim().replace(/\s+/g, " ");
  if (t.length <= 65) return t;
  const cut = t.slice(0, 65);
  const lastSpace = cut.lastIndexOf(" ");
  return lastSpace > 20 ? cut.slice(0, lastSpace) + "…" : cut.slice(0, 62) + "…";
};
function loadData(userId) {
  try {
    const saved = JSON.parse(localStorage.getItem(`${STORAGE_KEY}:${userId}`));
    if (Array.isArray(saved?.notes) && Array.isArray(saved?.tasks)) return saved;
  } catch {}
  return emptyWorkspace();
}
function loadDemoData() {
  try {
    const saved = JSON.parse(localStorage.getItem(`${STORAGE_KEY}:demo`));
    if (Array.isArray(saved?.notes) && Array.isArray(saved?.tasks)) {
      if (saved.demoVersion !== DEMO_DATA_VERSION && !saved.notes.length && !saved.tasks.length) {
        return structuredClone(seed);
      }
      return {
        notes: saved.notes.map(note => ({
          ...note,
          project: note.project || "General",
          content: note.content ?? note.text ?? "",
          summary: Array.isArray(note.summary) ? note.summary.join(". ") : note.summary || "",
          keyPoints: Array.isArray(note.keyPoints) ? note.keyPoints : [],
          createdAt: note.createdAt || note.created || new Date().toISOString(),
        })),
        tasks: saved.tasks.map(task => ({
          ...task,
          owner: task.owner || "Unassigned",
          dueDate: task.dueDate || null,
          project: task.project || "General",
          status: task.status || (task.done ? "done" : "todo"),
        })),
      };
    }
  } catch {}
  return structuredClone(seed);
}
function loadPreferences(user) {
  const defaults = defaultPreferences(user);
  try {
    const saved = JSON.parse(localStorage.getItem(`${SETTINGS_KEY}:${user?.uid || "demo"}`));
    if (!saved || typeof saved !== "object") return defaults;
    return {
      ...defaults,
      displayName: typeof saved.displayName === "string" && saved.displayName.trim() ? saved.displayName : defaults.displayName,
      theme: saved.theme === "light" ? "light" : "dark",
      density: saved.density === "compact" ? "compact" : "comfortable",
      defaultProject: typeof saved.defaultProject === "string" && saved.defaultProject ? saved.defaultProject : "General",
      defaultTaskFilter: ["all", "todo", "today", "done"].includes(saved.defaultTaskFilter) ? saved.defaultTaskFilter : "all",
      dueDateNotifications: saved.dueDateNotifications !== false,
    };
  } catch {
    return defaults;
  }
}
function localAnalysis(text, project) {
  const lines = text.split(/\n|(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
  const actionWords = /\b(need to|must|please|will|should|remember to|follow up|send|finish|complete|review|prepare|book|confirm|update|submit|create|check|schedule|deliver|share|call|email|fix|build|revise|practise|practice)\b/i;
  const dateMatch = (s) => {
    const iso = s.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
    if (iso) return iso[1];
    const day = s.match(/\b(today|tomorrow)\b/i);
    if (day) {
      const d = new Date(); if (day[1].toLowerCase() === "tomorrow") d.setDate(d.getDate()+1);
      return d.toISOString().slice(0,10);
    }
    const weekday = s.match(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i);
    if (weekday) {
      const map = {sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6};
      const d = new Date(); let diff = (map[weekday[1].toLowerCase()] - d.getDay() + 7) % 7; if (!diff) diff = 7;
      d.setDate(d.getDate()+diff); return d.toISOString().slice(0,10);
    }
    return null;
  };
  const actions = lines.filter(s => actionWords.test(s)).slice(0, 10).map(s => {
    const owner = s.match(/\b([A-Z][a-z]{2,})\s+(?:to|will|must|should)\b/);
    const rawTitle = s.replace(/^(we need to|i need to|i should|we should|please|remember to)\s*/i, "").replace(/[.!?]+$/, "").trim();
    const actionTitle = owner
      ? rawTitle.replace(new RegExp(`^${owner[1]}\\s+(?:to|will|must|should)\\s+`, "i"), "")
      : rawTitle;
    const title = shortenTitle(actionTitle.replace(/^([a-z])/, (_, letter) => letter.toUpperCase()));
    return {
      title,
      owner: owner?.[1] || "Unassigned",
      dueDate: dateMatch(s),
      priority: /\b(urgent|asap|today|critical|important|high priority)\b/i.test(s) ? "high" : /\b(later|when possible|low priority)\b/i.test(s) ? "low" : "medium",
      project
    };
  });
  const cleaned = lines.filter(s => !actionWords.test(s));
  const summarySource = cleaned.length
    ? cleaned.slice(0, 2).join(" ")
    : actions.length
      ? `The main task is to ${actions[0].title.charAt(0).toLowerCase()}${actions[0].title.slice(1)}`
      : lines.slice(0, 2).join(" ");
  const summary = summarySource.replace(/^\s*([a-z])/, (_, letter) => letter.toUpperCase()).replace(/[.!?]*$/, ".") || "Your note has been saved. Add more detail to generate a stronger summary.";
  return { title: shortenTitle(actions[0]?.title || lines[0]?.replace(/[.!?]+$/, "").slice(0, 48)) || "Untitled note", summary, keyPoints: lines.slice(0, 3), actions };
}

export default function App() {
  const [data, setData] = useState(emptyWorkspace);
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [workspaceUid, setWorkspaceUid] = useState(null);
  const [workspaceError, setWorkspaceError] = useState("");
  const [workspaceRetry, setWorkspaceRetry] = useState(0);
  const [demoWorkspaceReady, setDemoWorkspaceReady] = useState(false);
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [settingsReady, setSettingsReady] = useState(false);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [view, setView] = useState("landing");
  const [activeTab, setActiveTab] = useState("overview");
  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [noteText, setNoteText] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [project, setProject] = useState("General");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [latest, setLatest] = useState(null);
  const [showComposer, setShowComposer] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [modal, setModal] = useState(null);
  const [modalValue, setModalValue] = useState("");
  const [aiLive, setAiLive] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceInterim, setVoiceInterim] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [imageBusy, setImageBusy] = useState(false);
  const [extractedImageText, setExtractedImageText] = useState("");
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const recognitionRef = useRef(null);
  const imageInputRef = useRef(null);
  const textareaRef = useRef(null);
  const lastAuthUid = useRef(null);
  const [formatBold, setFormatBold] = useState(false);
  const [formatItalic, setFormatItalic] = useState(false);
  const [formatBullet, setFormatBullet] = useState(false);
  const syncing = useRef(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, u => {
      const uid = u?.uid || null;
      if (lastAuthUid.current !== uid) setData(emptyWorkspace());
      lastAuthUid.current = uid;
      setUser(u);
      setPreferences(loadPreferences(u));
      setSettingsReady(true);
      setAuthReady(true);
      setWorkspaceUid(null);
      setWorkspaceError("");
      setNotice("");
      if (u) setView("workspace");
    });
    return unsub;
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (user || view !== "workspace") {
      setDemoWorkspaceReady(false);
      return;
    }
    setDemoWorkspaceReady(false);
    setData(loadDemoData());
    setDemoWorkspaceReady(true);
  }, [user, view]);

  useEffect(() => {
    if (!user) return undefined;
    const uid = user.uid;
    let active = true;
    setWorkspaceUid(null);
    setWorkspaceError("");
    const workspaceRef = ref(db, `users/${uid}/workspace`);
    const unsubscribe = onValue(workspaceRef, snapshot => {
      if (!active) return;
      const workspace = snapshot.val();
      if (workspace && Array.isArray(workspace.notes) && Array.isArray(workspace.tasks)) {
        setData({ notes: workspace.notes, tasks: workspace.tasks });
      } else {
        setData(loadData(uid));
      }
      setWorkspaceUid(uid);
    }, error => {
      if (!active) return;
      setWorkspaceError(`Could not load your private workspace: ${error.message}`);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [user, workspaceRetry]);

  useEffect(() => {
    if (!user || workspaceUid !== user.uid || workspaceError) return;
    const workspaceRef = ref(db, `users/${user.uid}/workspace`);
    const serialized = JSON.stringify(data);
    localStorage.setItem(`${STORAGE_KEY}:${user.uid}`, serialized);
    set(workspaceRef, data).catch(error => {
      setNotice(`Could not sync your workspace: ${error.message}`);
    });
  }, [data, user, workspaceUid, workspaceError]);

  useEffect(() => {
    if (!user && view === "workspace" && demoWorkspaceReady) {
      localStorage.setItem(`${STORAGE_KEY}:demo`, JSON.stringify({ ...data, demoVersion: DEMO_DATA_VERSION }));
    }
  }, [data, user, view, demoWorkspaceReady]);

  useEffect(() => {
    if (activeTab === "tasks") setFilter(preferences.defaultTaskFilter);
  }, [activeTab, preferences.defaultTaskFilter]);

  useEffect(() => {
    fetch("/api/health").then(r => r.json()).then(v => setAiLive(v.aiConfigured)).catch(() => setAiLive(false));
  }, []);
  useEffect(() => {
    if (user && (view === "login" || view === "landing")) {
      setView("workspace");
    }
  }, [user, view]);
  useEffect(() => {
    setSpeechSupported(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
  }, []);
  useEffect(() => {
    if ((!showComposer || activeTab !== "notes") && recognitionRef.current) {
      recognitionRef.current.stop();
    }
  }, [activeTab, showComposer]);
  useEffect(() => () => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
  }, []);

  const tasks = data.tasks;
  const tasksOnDate = (dateStr) => tasks.filter(t => t.dueDate === dateStr);
  const openTasks = tasks.filter(t => t.status !== "done");
  const doneTasks = tasks.filter(t => t.status === "done");
  const overdue = openTasks.filter(t => t.dueDate && t.dueDate < todayISO());
  const dueToday = openTasks.filter(t => t.dueDate === todayISO());
  const projects = [...new Set([...data.notes.map(n => n.project), ...tasks.map(t => t.project)].filter(Boolean))];
  const visibleTasks = useMemo(() => tasks.filter(t => {
    const matchesFilter = filter === "all" || (filter === "todo" && t.status !== "done") || (filter === "done" && t.status === "done") || (filter === "today" && t.dueDate === todayISO() && t.status !== "done");
    const matchesQuery = `${t.title} ${t.owner} ${t.project}`.toLowerCase().includes(query.toLowerCase());
    return matchesFilter && matchesQuery;
  }), [tasks, filter, query]);

  function updateTask(id, patch) {
    setData(prev => ({ ...prev, tasks: prev.tasks.map(t => t.id === id ? { ...t, ...patch } : t) }));
  }
  function removeTask(id) {
    setData(prev => ({ ...prev, tasks: prev.tasks.filter(t => t.id !== id) }));
  }
  function prevMonth() {
    setCalendarMonth(d => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  }
  function nextMonth() {
    setCalendarMonth(d => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  }
  function selectDate(dateStr) {
    setSelectedCalendarDate(dateStr);
    setCalendarOpen(false);
    setActiveTab("tasks");
    setShowComposer(true);
  }
  function addTaskForDate(title, dueDate) {
    setData(prev => ({
      ...prev,
      tasks: [{ id: crypto.randomUUID(), title: shortenTitle(title), owner: "You", dueDate, priority: "medium", project: "General", status: "todo" }, ...prev.tasks]
    }));
    setSelectedCalendarDate(null);
  }
  function toggleVoiceInput() {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setNotice("Voice input is not supported by this browser. You can still type or paste your note.");
      return;
    }
    const recognition = new Recognition();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onstart = () => {
      setIsListening(true);
      setVoiceInterim("");
      setNotice("Listening. Your browser's speech service transcribes audio. Tap Stop recording when you're done.");
    };
    recognition.onresult = event => {
      let finalTranscript = "";
      let interimTranscript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const transcript = event.results[index][0].transcript;
        if (event.results[index].isFinal) finalTranscript += transcript;
        else interimTranscript += transcript;
      }
      if (finalTranscript.trim()) {
        setNoteText(current => `${current}${current && !/\s$/.test(current) ? " " : ""}${finalTranscript.trim()}`);
      }
      setVoiceInterim(interimTranscript.trim());
    };
    recognition.onerror = event => {
      const message = event.error === "not-allowed" || event.error === "service-not-allowed"
        ? "Microphone access was denied. Allow microphone access in your browser settings and try again."
        : event.error === "no-speech"
          ? "No speech was detected. Try again when you're ready."
          : event.error === "network"
            ? "Voice recognition needs a network connection. Check your connection and try again."
            : `Voice recognition stopped (${event.error}). Please try again.`;
      setNotice(message);
      setIsListening(false);
      setVoiceInterim("");
      recognitionRef.current = null;
    };
    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        setIsListening(false);
        setVoiceInterim("");
        recognitionRef.current = null;
        setNotice("Voice dictation finished. You can edit your note or continue.");
      }
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch (error) {
      recognitionRef.current = null;
      setIsListening(false);
      setNotice(`Could not start voice recognition: ${error.message}`);
    }
  }
  function handleImageChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setNotice("Please upload an image file (PNG, JPG, WebP or HEIC).");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setNotice("Image is too large. Please use an image under 12 MB.");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setNotice("");
  }
  function removeImage() {
    setImageFile(null);
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImagePreview("");
    setExtractedImageText("");
    setNotice("");
  }
  function editNote(note) {
    setNoteTitle(note.title || "");
    setNoteText(note.content || "");
    setProject(note.project || "General");
    setEditingNoteId(note.id);
    setShowComposer(false);
    setActiveTab("notes");
    setNotice("");
  }
  async function savePreferences() {
    const displayName = preferences.displayName.trim();
    if (!displayName) {
      setNotice("Enter a display name before saving settings.");
      return;
    }
    setSettingsBusy(true);
    setNotice("");
    try {
      if (user && auth.currentUser && auth.currentUser.displayName !== displayName) {
        await updateProfile(auth.currentUser, { displayName });
      }
      const savedPreferences = { ...preferences, displayName };
      localStorage.setItem(`${SETTINGS_KEY}:${user?.uid || "demo"}`, JSON.stringify(savedPreferences));
      setPreferences(savedPreferences);
      setProject(savedPreferences.defaultProject);
      setFilter(savedPreferences.defaultTaskFilter);
      setNotice("Settings saved.");
    } catch (error) {
      setNotice(`Could not save your profile: ${error.message}`);
    } finally {
      setSettingsBusy(false);
    }
  }
  function cancelNoteEdit() {
    setEditingNoteId(null);
    setNoteTitle("");
    setNoteText("");
    setNotice("");
  }
  function insertAtCursor(text) {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const val = ta.value;
    ta.value = val.slice(0, start) + text + val.slice(end);
    ta.selectionStart = ta.selectionEnd = start + text.length;
    setNoteText(ta.value);
  }
  function toggleBold() {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = ta.value.slice(start, end);
    insertAtCursor(selected ? `**${selected}**` : "**bold text**");
    setFormatBold(!formatBold);
  }
  function toggleItalic() {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = ta.value.slice(start, end);
    insertAtCursor(selected ? `*${selected}*` : "*italic text*");
    setFormatItalic(!formatItalic);
  }
  function addBullet() {
    const ta = textareaRef.current;
    if (!ta) return;
    const lines = ta.value.split("\n").map(l => (l.trim() ? "• " + l : l)).join("\n");
    setNoteText(lines);
    setFormatBullet(!formatBullet);
  }
  function saveNoteEdit() {
    const title = noteTitle.trim();
    if (!title) {
      setNotice("Enter a title for this note before saving.");
      return;
    }
    setData(prev => ({
      ...prev,
      notes: prev.notes.map(note => note.id === editingNoteId
        ? { ...note, title, content: noteText, updatedAt: new Date().toISOString() }
        : note)
    }));
    setEditingNoteId(null);
    setNoteTitle("");
    setNoteText("");
    setNotice("Your note changes have been saved.");
  }
  function openModal(type) {
    setModalValue("");
    setModal({type, title: type === "task" ? "Add task" : "New project"});
  }
  function closeModal() {
    setModal(null);
    setModalValue("");
  }
  function confirmModal() {
    const value = modalValue.trim();
    if (!value) return;
    if (modal.type === "task") {
      setData(prev => ({ ...prev, tasks: [{ id: crypto.randomUUID(), title: value, owner: "You", dueDate: null, priority: "medium", project: "General", status: "todo" }, ...prev.tasks] }));
    } else if (modal.type === "project") {
      setProject(value);
      setActiveTab("notes");
      setShowComposer(true);
    }
    closeModal();
  }
  async function extractImageText() {
    if (!imageFile) return;
    setImageBusy(true); setNotice("");
    try {
      const response = await fetch("/api/analyze-image?project=" + encodeURIComponent(project), {
        method: "POST", headers: { "Content-Type": imageFile.type }, body: imageFile
      });
      if (response.ok) {
        const result = await response.json();
        if (typeof result.extractedText !== "string") {
          throw new Error("The AI service returned an invalid response. Please retry.");
        }
        const extracted = result.extractedText.trim();
        if (!extracted) {
          throw new Error("No readable text was found in the image. Try a clearer image or type the note instead.");
        }
        setExtractedImageText(extracted);
        setNoteText(extracted);
        setNotice(result.summary ? "Text extracted from image — tap “Make sense of this” to summarise and turn it into actions." : "Text extracted from image.");
      } else {
        const err = await response.json().catch(() => ({}));
        if (response.status === 503) {
          throw new Error("Live image extraction is unavailable. Configure GEMINI_API_KEY on the API server.");
        }
        throw new Error(err.error || `Image extraction failed (HTTP ${response.status}).`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "An unexpected error occurred.";
      setNotice(`Image extraction failed: ${message}`);
    } finally {
      setImageBusy(false);
    }
  }
  async function analyseNote(e) {
    e?.preventDefault();
    if (!noteText.trim()) return;
    setBusy(true); setNotice(""); setLatest(null);
    let result;
    try {
      const response = await fetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: noteText, project })
      });
      if (response.ok) result = await response.json();
      else {
        const err = await response.json().catch(() => ({}));
        if (response.status !== 503) throw new Error(err.error || "Analysis failed");
        result = localAnalysis(noteText, project);
        setNotice("Local smart analysis used. Add a Gemini API key to enable live AI summaries.");
      }
    } catch (err) {
      result = localAnalysis(noteText, project);
      setNotice("Using local smart analysis because the AI service is unavailable.");
    }
    const note = {
      id: crypto.randomUUID(), title: shortenTitle(result.title) || "New note", project,
      createdAt: new Date().toISOString(), summary: result.summary || "",
      keyPoints: result.keyPoints || [], content: noteText
    };
    const newTasks = (result.actions || []).map(a => ({
      id: crypto.randomUUID(), title: shortenTitle(a.title), owner: a.owner || "Unassigned",
      dueDate: a.dueDate || null, priority: ["high","medium","low"].includes(a.priority) ? a.priority : "medium",
      project: a.project || project, status: "todo", noteId: note.id
    }));
    setData(prev => ({ notes: [note, ...prev.notes], tasks: [...newTasks, ...prev.tasks] }));
    setLatest({ note, tasks: newTasks });
    setNoteText("");
    setBusy(false);
  }

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "tasks", label: "My tasks", icon: ListTodo, count: openTasks.length },
    { id: "notes", label: "Notes library", icon: FileText },
    { id: "projects", label: "Projects", icon: FolderKanban },
    { id: "settings", label: "Settings", icon: Settings2 }
  ];

  const sessionInitial = user ? preferences.displayName.slice(0, 2).toUpperCase() : null;
  const sessionLabel = user ? user.email : "Guest";
  const sessionStatus = user ? "Signed in" : "Local workspace";
  const sessionDropdown = sessionOpen ? (
    <div className="session-dropdown">
      <div className="session-row"><strong>{sessionLabel}</strong><span className="session-badge">{sessionStatus}</span></div>
      <div className="session-divider"/>
      {user ? (
        <button className="session-btn" onClick={() => { handleSignOut(); setSessionOpen(false); }}>Sign out</button>
      ) : (
        <button className="session-btn" onClick={() => { setView("login"); setSessionOpen(false); }}>Sign in to sync</button>
      )}
    </div>
  ) : null;

  if (!authReady) {
    return <LoadingScreen />;
  }
  if (user && workspaceError) {
    return (
      <main className="public-site">
        <section className="login-layout">
          <div className="login-story">
            <div className="public-eyebrow"><span/> PRIVATE WORKSPACE</div>
            <h1>Your data stays<br/><span>private.</span></h1>
            <p>{workspaceError} Verify that the published Firebase Realtime Database rules restrict each user to their own UID.</p>
            <button className="primary-button" onClick={() => setWorkspaceRetry(retry => retry + 1)}>Retry loading workspace</button>
            <button className="login-demo-button" onClick={handleSignOut}>Sign out</button>
          </div>
        </section>
      </main>
    );
  }
  if (user && workspaceUid !== user.uid) {
    return <LoadingScreen />;
  }
  if (view === "landing") {
    return <Landing onLogin={() => setView("login")} onEnterWorkspace={() => user ? setView("workspace") : setView("login")} onDemo={() => setView("workspace")} onAuthenticated={() => setView("workspace")} />;
  }
  if (view === "login") {
    return <Login onAuthenticated={() => setView("workspace")} />;
  }
  if (!user && view !== "workspace") {
    return <Landing onLogin={() => setView("login")} onEnterWorkspace={() => setView("login")} onDemo={() => setView("workspace")} onAuthenticated={() => setView("workspace")} />;
  }

  function handleSignOut() {
    setView("landing");
    firebaseSignOut(auth).catch(() => setNotice("Could not sign out. Try again."));
  }

  return (
    <div className={`app-shell theme-${preferences.theme} density-${preferences.density}`}>
      <div className="ambient ambient-one" /><div className="ambient ambient-two" />
      {showMobileNav && <button className="mobile-nav-backdrop" aria-label="Close navigation" onClick={() => setShowMobileNav(false)} />}
      <aside className={`sidebar ${showMobileNav ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><Sparkles size={19}/></div><span>clarity<span className="brand-dot">.</span></span></div>
        <div className="workspace-switch"><div className="workspace-avatar">{user ? "B" : "D"}</div><div><strong>{user ? "Personal workspace" : "Demo workspace"}</strong><small>{user ? "Free plan" : "Demo mode"}</small></div><ChevronDown size={15}/></div>
        <div className="nav-label">WORKSPACE</div>
        <nav>{navItems.map(item => <button key={item.id} className={`nav-item ${activeTab===item.id?"active":""}`} onClick={()=>{setActiveTab(item.id);setShowMobileNav(false)}}><item.icon size={18}/><span>{item.label}</span>{item.count!==undefined&&<em>{item.count}</em>}</button>)}</nav>
        <div className="nav-label project-label">YOUR PROJECTS <button onClick={()=>setActiveTab("projects")}><Plus size={14}/></button></div>
        <div className="project-list">{projects.slice(0,5).map((p,i)=><button key={p} onClick={()=>{setActiveTab("projects");setQuery(p)}}><span className={`project-dot dot-${i%4}`}/>{p}</button>)}</div>
        <div className="sidebar-bottom">
          <div className="upgrade-card"><div className="upgrade-icon"><Zap size={16}/></div><strong>Make space for focus.</strong><p>Let Clarity turn the noise into your next move.</p><button onClick={()=>{setActiveTab("notes");setShowComposer(true)}}>Try note assistant <ArrowRight size={14}/></button></div>
          <button className={`nav-item settings ${activeTab==="settings"?"active":""}`} onClick={()=>{setActiveTab("settings");setShowMobileNav(false);setNotice("");}}><Settings2 size={18}/>Settings</button>
          <div className="profile"><div className="profile-avatar">{preferences.displayName.slice(0,1).toUpperCase()||"U"}</div><div><strong>{preferences.displayName}</strong><small>{user?`Signed in to Clarity`:"Local workspace"}</small></div>{user?<button className="nav-item settings" onClick={handleSignOut}><Settings2 size={16}/> <span style={{fontSize:"10px"}}>Sign out</span></button>:<button className="nav-item settings" onClick={()=>setView("login")}><Settings2 size={16}/> <span style={{fontSize:"10px"}}>Sign in to sync</span></button>}</div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu icon-button" onClick={()=>setShowMobileNav(!showMobileNav)}><Menu size={19}/></button>
          <div className="breadcrumb">Workspace <span>/</span> <b>{navItems.find(n=>n.id===activeTab)?.label || "Projects"}</b></div>
          <div className="top-actions"><div className="status-pill"><span className={`status-dot ${aiLive?"live":""}`}/>{aiLive?"AI connected":"Smart mode"}</div><button className="icon-button notification" onClick={()=>setActiveTab("tasks")} aria-label="View tasks"><Bell size={18}/>{preferences.dueDateNotifications&&dueToday.length>0&&<span className="notification-badge"/>}</button>{user&&<><div className="top-avatar" onClick={()=>setSessionOpen(!sessionOpen)}>{sessionInitial}</div>{sessionDropdown}</>}</div>
        </header>

        {activeTab === "overview" && <section className="page-content">
          <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> {currentTime.toLocaleDateString(undefined, { weekday: "long" }).toUpperCase()}, YOUR SPACE IS READY</div><h1>{getGreeting(currentTime)}<span className="blue-period">.</span></h1><p className="subheading">A clearer mind starts with a clearer plan.</p></div><button className="primary-button" onClick={()=>{setActiveTab("notes");setShowComposer(true)}}><Plus size={17}/> New note <span className="shortcut">⌘ N</span></button></div>
          <div className="stat-grid">
            <Stat icon={ListTodo} label="Open tasks" value={openTasks.length} meta={`${doneTasks.length} completed so far`} tone="blue"/>
            <Stat icon={CalendarDays} label="Due today" value={dueToday.length} meta={dueToday.length?"Keep these moving":"Nothing urgent today"} tone="cyan"/>
            <Stat icon={Activity} label="Overdue" value={overdue.length} meta={overdue.length?"Needs your attention":"You're all caught up"} tone="violet"/>
            <Stat icon={Target} label="Completion" value={`${tasks.length?Math.round(doneTasks.length/tasks.length*100):0}%`} meta="Across all your tasks" tone="green"/>
          </div>
          <div className="content-grid">
            <div className="main-column">
              <div className="section-heading"><div><h2>Today’s focus</h2><p>The next few things worth your attention.</p></div><button className="text-button" onClick={()=>setActiveTab("tasks")}>View all tasks <ArrowRight size={15}/></button></div>
              <div className="focus-card">
                {openTasks.filter(t=>t.dueDate===todayISO() || t.priority==="high").slice(0,4).length ? openTasks.filter(t=>t.dueDate===todayISO() || t.priority==="high").slice(0,4).map(t=><TaskRow key={t.id} task={t} onToggle={()=>updateTask(t.id,{status:t.status==="done"?"todo":"done"})} onDelete={()=>removeTask(t.id)}/>) : <EmptyState icon={CheckCheck} title="You're in a good place" text="No urgent tasks. Capture a note or enjoy the breathing room."/>}
                <button className="add-task-row" onClick={()=>{setActiveTab("tasks");setNotice("Use the Add task button to create a task.")}}><Plus size={16}/> Add a task</button>
              </div>
              <div className="section-heading notes-heading"><div><h2>Recent notes</h2><p>Your thoughts, now easier to find.</p></div><button className="text-button" onClick={()=>setActiveTab("notes")}>All notes <ArrowRight size={15}/></button></div>
              <div className="recent-notes">{data.notes.slice(0,2).map(n=><NoteCard key={n.id} note={n} taskCount={tasks.filter(t=>t.noteId===n.id).length} onOpen={editNote} onEdit={()=>editNote(n)}/>)}</div>
            </div>
            <aside className="right-column">
              <div className="assistant-card">
                <div className="assistant-top"><div className="assistant-orb"><Sparkles size={19}/></div><span>CLARITY AI</span><span className="online-dot"/></div>
                <h3>Turn a brain dump<br/>into a clear next step.</h3>
                <p>Paste a transcript, meeting notes or a messy thought. I’ll find the signal.</p>
                <button className="assistant-button" onClick={()=>{setActiveTab("notes");setShowComposer(true)}}><Sparkles size={16}/> Organise my notes <ArrowRight size={15}/></button>
                <div className="assistant-foot"><span><Check size={13}/> Summaries</span><span><Check size={13}/> Action items</span></div>
              </div>
              <div className="mini-panel">
                <div className="mini-panel-head"><h3>Project pulse</h3><button onClick={()=>setActiveTab("projects")}><ArrowRight size={15}/></button></div>
                {projects.slice(0,3).map((p,i)=>{const count=openTasks.filter(t=>t.project===p).length;return <div className="pulse-row" key={p}><div className={`pulse-icon pulse-${i%3}`}><FolderKanban size={15}/></div><div className="pulse-info"><strong>{p}</strong><small>{count} open {count===1?"task":"tasks"}</small></div><span className="pulse-count">{count}</span></div>})}
                {!projects.length&&<p className="muted-small">Projects appear here when you add notes.</p>}
              </div>
              <div className="quote-card"><div className="quote-spark"><Sparkles size={15}/></div><p>“You don’t have to remember everything. You just need a place you trust.”</p><span>A LITTLE CLARITY FOR TODAY</span></div>
            </aside>
          </div>
        </section>}

        {activeTab === "notes" && <section className="page-content">
          {editingNoteId ? <>
            <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> NOTE LIBRARY</div><h1>Edit your note<span className="blue-period">.</span></h1><p className="subheading">Update the title or note content, then save your changes.</p></div><button className="icon-button" onClick={cancelNoteEdit} aria-label="Close note editor"><X size={18}/></button></div>
            <div className="composer-card note-editor">
              <label className="note-editor-label" htmlFor="edit-note-title">Title</label>
              <input id="edit-note-title" className="note-editor-title" value={noteTitle} onChange={event=>setNoteTitle(event.target.value)} maxLength={120} required />
              <label className="note-editor-label" htmlFor="edit-note-content">Note</label>
              <textarea id="edit-note-content" value={noteText} onChange={event=>setNoteText(event.target.value)} placeholder="Write your note..." />
              {notice&&<div className="notice" role="status"><Activity size={14}/>{notice}</div>}
              <div className="note-editor-actions"><button className="login-demo-button" onClick={cancelNoteEdit}>Cancel</button><button className="primary-button" onClick={saveNoteEdit}><Check size={16}/> Save changes</button></div>
            </div>
          </> : <>
          <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> YOUR SECOND BRAIN</div><h1>Notes, made useful<span className="blue-period">.</span></h1><p className="subheading">Drop in the messy version. Leave with a plan.</p></div><button className="primary-button" onClick={()=>setShowComposer(true)}><Plus size={17}/> New note</button></div>
          {showComposer && <div className="composer-card">
            <div className="composer-header"><div><div className="composer-title"><div className="composer-icon"><AudioLines size={18}/></div><div><h2>Note assistant</h2><p>Paste anything. Clarity will pull out what matters.</p></div></div></div><button className="icon-button" onClick={()=>setShowComposer(false)}><X size={18}/></button></div>
            <form onSubmit={analyseNote}>
              {imagePreview && <div className="image-preview"><img src={imagePreview} alt="Uploaded image"/><span className="image-name">{imageFile.name}</span><button className="image-remove" onClick={removeImage} aria-label="Remove image"><X size={13}/></button></div>}
              <div className="format-toolbar"><button className={`format-btn ${formatBold?"active":""}`} onClick={toggleBold} aria-label="Bold">B</button><button className={`format-btn ${formatItalic?"active":""}`} onClick={toggleItalic} aria-label="Italic">I</button><button className="format-btn" onClick={()=>insertAtCursor("\n• ")} aria-label="Bullet list">•</button><button className="format-btn" onClick={()=>insertAtCursor("\n1. ")} aria-label="Numbered list">1.</button><button className="format-btn" onClick={addBullet} aria-label="Convert to bullets">¶</button></div>
              <textarea ref={textareaRef} aria-label="Note content" value={noteText} onChange={e=>setNoteText(e.target.value)} placeholder={"Paste meeting notes, a voice transcript, study notes or a brain dump...\n\nExample: We need to ship the new homepage. Thando will send the final copy by Friday. I should review the mobile layout tomorrow."} />
              {isListening&&<div className="voice-transcript" role="status" aria-live="polite"><span className="voice-pulse"/>{voiceInterim||"Listening for speech..."}</div>}
              <div className="composer-controls"><label className="project-select"><FolderKanban size={15}/><select value={project} onChange={e=>setProject(e.target.value)}>{[...new Set(["General",...projects])].map(p=><option key={p}>{p}</option>)}</select><ChevronDown size={14}/></label>{speechSupported?<button type="button" className={`voice-button ${isListening?"recording":""}`} onClick={toggleVoiceInput} aria-pressed={isListening} aria-label={isListening?"Stop voice dictation":"Start voice dictation"} disabled={busy}>{isListening?<AudioLines size={16}/>:<Mic size={16}/>}<span>{isListening?"Stop recording":"Dictate note"}</span></button>:<span className="voice-unavailable" title="Try a browser that supports speech recognition">Voice input unavailable</span>}<button type="button" className="image-button" onClick={()=>imageInputRef.current.click()} disabled={busy||imageBusy} aria-label="Add image to note"><Image size={15}/> Add image</button><input ref={imageInputRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleImageChange} />{imageFile&&<button type="button" className="extract-button" disabled={imageBusy} onClick={extractImageText} aria-label="Extract text from image">{imageBusy?<><span className="spinner"/> Extracting...</>:<><Image size={15}/> Extract text from image</>}</button>}<span className="privacy-note"><Check size={13}/> Saved privately in this browser</span><button className="primary-button analyze-button" disabled={busy||!noteText.trim()}>{busy?<><span className="spinner"/> Thinking...</>:<><Sparkles size={16}/> Make sense of this <ArrowRight size={15}/></>}</button></div>
            </form>
            {notice&&<div className="notice"><Activity size={14}/>{notice}</div>}
            {latest&&<div className="analysis-result"><div className="result-top"><div className="result-check"><Check size={16}/></div><div><strong>Note organised</strong><small>{latest.tasks.length} action {latest.tasks.length===1?"item":"items"} found and added to your task list</small></div></div><h3 className="result-main-task">{latest.note.title}</h3>{latest.note.summary&&<ul className="summary-bullets">{latest.note.summary.split(/(?<=[.!?])\s+/).filter(Boolean).map((s,i)=><li key={i}>{s}</li>)}</ul>}{latest.tasks.length>0&&<div className="result-actions">{latest.tasks.map(t=><div key={t.id}><CheckCheck size={14}/><span>{t.title}</span><small>{t.owner} · {dateLabel(t.dueDate)}</small></div>)}</div>}</div>}
          </div>}
          <div className="library-toolbar"><div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search your notes..."/></div><span className="result-count">{data.notes.length} notes</span></div>
          <div className="notes-library">{data.notes.filter(n=>`${n.title} ${n.project} ${n.summary}`.toLowerCase().includes(query.toLowerCase())).map(n=><NoteCard key={n.id} note={n} taskCount={tasks.filter(t=>t.noteId===n.id).length} expanded onOpen={editNote} onDelete={()=>setData(p=>({...p,notes:p.notes.filter(x=>x.id!==n.id),tasks:p.tasks.filter(t=>t.noteId!==n.id)}))} onEdit={()=>editNote(n)}/>)}</div>
          {!data.notes.length&&<EmptyState icon={Inbox} title="Your notes library is empty" text="Add a note and let Clarity turn it into something actionable."/>}
          </>}
        </section>}

        {activeTab === "tasks" && <section className="page-content">
          <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> ONE LIST. LESS MENTAL LOAD.</div><h1>Your action list<span className="blue-period">.</span></h1><p className="subheading">Every next step, gathered from all your notes.</p></div><button className="primary-button" onClick={()=>setModal({type:"task",title:"Add task"})}><Plus size={17}/> Add task</button></div>
          <div className="task-toolbar"><div className="filter-tabs">{[["all","All tasks"],["todo","To do"],["today","Due today"],["done","Completed"]].map(([id,label])=><button key={id} className={filter===id?"selected":""} onClick={()=>setFilter(id)}>{label}{id==="todo"&&<span>{openTasks.length}</span>}</button>)}</div><div className="search-box task-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a task..."/></div><button className="icon-button" onClick={()=>setCalendarOpen(!calendarOpen)} aria-label="Calendar"><Calendar size={16}/></button></div>
          <div className="task-list-card">{visibleTasks.length?visibleTasks.map(t=><TaskRow key={t.id} task={t} onToggle={()=>updateTask(t.id,{status:t.status==="done"?"todo":"done"})} onDelete={()=>removeTask(t.id)} detailed/>):<EmptyState icon={ListTodo} title="Nothing in this view" text="Try another filter or add a new task."/>}</div>
          <p className="task-footnote"><Sparkles size={14}/> Tasks extracted from your notes stay linked to their original context.</p>
        </section>}
        {calendarOpen&&<div className="calendar-backdrop" onClick={()=>setCalendarOpen(false)} aria-hidden="true"><div className="calendar-panel" onClick={e=>e.stopPropagation()}>
          <div className="calendar-head"><button className="calendar-nav calendar-prev" onClick={prevMonth}><ArrowLeft size={14}/></button><div className="calendar-month">{monthLabel(calendarMonth)}</div><button className="calendar-nav calendar-next" onClick={nextMonth}><ArrowRight size={14}/></button></div>
          <div className="calendar-week"><div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div></div>
          <div className="calendar-grid">
            {Array.from({length: firstDayOfMonth(calendarMonth)}).map((_,i)=><div key={i} className="calendar-day empty"/>)}
            {Array.from({length: daysInMonth(calendarMonth)},(_,i)=>{const day=i+1;const date=new Date(calendarMonth.getFullYear(),calendarMonth.getMonth(),day);const dateStr=date.toISOString().slice(0,10);const dayTasks=tasksOnDate(dateStr);const today=isToday(date);const selected=selectedCalendarDate===dateStr;return <div key={day} className={`calendar-day ${today?"today":""} ${selected?"selected":""} ${dayTasks.length?"has-tasks":""}`} onClick={()=>selectDate(dateStr)}>{day}{dayTasks.length>0&&<span className="calendar-day-count">{dayTasks.length}</span>}</div>})}
          </div>
          <div className="calendar-foot">{selectedCalendarDate&&<><button className="calendar-btn calendar-add" onClick={()=>{setShowComposer(true);setCalendarOpen(false);}}>Add task for {new Date(selectedCalendarDate).toLocaleDateString("en",{weekday:"long",month:"long",day:"numeric"})}</button></>}</div>
        </div></div>}

        {activeTab === "projects" && <section className="page-content">
          <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> EVERYTHING IN ITS PLACE</div><h1>Projects<span className="blue-period">.</span></h1><p className="subheading">A simple view of what’s moving and what needs you.</p></div><button className="primary-button" onClick={()=>setModal({type:"project",title:"New project"})}><Plus size={17}/> New project</button></div>
          <div className="project-grid">{projects.map((p,i)=>{const pt=tasks.filter(t=>t.project===p);const complete=pt.filter(t=>t.status==="done").length;return <div className="project-card" key={p}><div className={`project-card-icon dot-bg-${i%4}`}><FolderKanban size={20}/></div><div className="project-card-top"><span>{pt.length} tasks</span><MoreHorizontal size={18}/></div><h3>{p}</h3><p>{data.notes.filter(n=>n.project===p).length} notes connected</p><div className="progress-track"><span style={{width:`${pt.length?complete/pt.length*100:0}%`}}/></div><div className="progress-caption"><span>{complete} completed</span><span>{pt.length-complete} remaining</span></div></div>})}</div>
          {!projects.length&&<EmptyState icon={FolderKanban} title="Start with a project" text="Create a project while adding your next note."/>}
        </section>}
        {activeTab === "settings" && <section className="page-content settings-page">
          <div className="welcome-row">
            <div><div className="eyebrow"><span className="eyebrow-line"/> PERSONALIZE YOUR SPACE</div><h1>Settings<span className="blue-period">.</span></h1><p className="subheading">Manage your profile and workspace preferences.</p></div>
            <button className="primary-button" onClick={savePreferences} disabled={settingsBusy || !settingsReady}>{settingsBusy?<><span className="spinner"/> Saving...</>:<><Check size={16}/> Save settings</>}</button>
          </div>
          <div className="settings-grid">
            <section className="settings-card">
              <div className="settings-card-heading"><User size={17}/><div><h2>Account & profile</h2><p>Your name and sign-in details.</p></div></div>
              <label className="settings-field"><span>Display name</span><input value={preferences.displayName} maxLength={60} onChange={event=>setPreferences(current=>({...current,displayName:event.target.value}))} /></label>
              <label className="settings-field"><span>Email address</span><input value={user?.email || "Demo account"} readOnly /></label>
              <p className="settings-help">{user?"Your email is managed by your sign-in provider.":"Demo settings are saved only in this browser."}</p>
              <button className="settings-secondary-button" onClick={handleSignOut}>{user?"Sign out":"Exit demo mode"}</button>
            </section>
            <section className="settings-card">
              <div className="settings-card-heading"><Sun size={17}/><div><h2>Appearance</h2><p>Choose the look and density of your workspace.</p></div></div>
              <label className="settings-field"><span>Color theme</span><select value={preferences.theme} onChange={event=>setPreferences(current=>({...current,theme:event.target.value}))}><option value="dark">Dark</option><option value="light">Light</option></select></label>
              <label className="settings-field"><span>Layout density</span><select value={preferences.density} onChange={event=>setPreferences(current=>({...current,density:event.target.value}))}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label>
            </section>
            <section className="settings-card">
              <div className="settings-card-heading"><FolderKanban size={17}/><div><h2>Workspace preferences</h2><p>Set defaults for new notes and tasks.</p></div></div>
              <label className="settings-field"><span>Default project for new notes</span><select value={preferences.defaultProject} onChange={event=>setPreferences(current=>({...current,defaultProject:event.target.value}))}>{[...new Set(["General", ...projects, preferences.defaultProject])].map(name=><option key={name} value={name}>{name}</option>)}</select></label>
              <label className="settings-field"><span>Default task list view</span><select value={preferences.defaultTaskFilter} onChange={event=>setPreferences(current=>({...current,defaultTaskFilter:event.target.value}))}><option value="all">All tasks</option><option value="todo">To do</option><option value="today">Due today</option><option value="done">Completed</option></select></label>
            </section>
            <section className="settings-card">
              <div className="settings-card-heading"><Bell size={17}/><div><h2>Notifications</h2><p>Choose which reminders appear in your workspace.</p></div></div>
              <label className="settings-toggle"><span><strong>Due-today indicator</strong><small>Show a badge on the task bell when tasks are due today.</small></span><input type="checkbox" checked={preferences.dueDateNotifications} onChange={event=>setPreferences(current=>({...current,dueDateNotifications:event.target.checked}))}/></label>
            </section>
          </div>
          {notice&&<div className="notice settings-notice" role="status">{notice}</div>}
        </section>}
        <footer className="footer"><span>CLARITY WORKSPACE</span><span>Less noise. More meaningful progress.</span></footer>
      </main>
      {modal&&<div className="modal-backdrop" onClick={closeModal} aria-hidden="true"><div className="modal" onClick={e=>e.stopPropagation()}>
        <div className="modal-head">{modal.title}<button className="modal-close" onClick={closeModal} aria-label="Close"><X size={16}/></button></div>
        <div className="modal-body"><label className="modal-label">{modal.type==="task"?"What needs to get done?":"Name your project"}</label><input className="modal-input" autoFocus value={modalValue} onChange={e=>setModalValue(e.target.value)} placeholder={modal.type==="task"?"e.g. Review the mobile landing page":"e.g. Website redesign"} /></div>
        <div className="modal-foot"><button className="modal-btn modal-cancel" onClick={closeModal}>Cancel</button><button className="modal-btn modal-confirm" onClick={confirmModal} disabled={!modalValue.trim()}>{modal.type==="task"?"Add task":"Create project"}</button></div>
      </div></div>}
    </div>
  );
}

function LoadingScreen() {
  return (
    <main className="public-site">
      <div className="loading-screen" role="status" aria-label="Loading">
        <span className="spinner loading-spinner" aria-hidden="true" />
      </div>
    </main>
  );
}

function Stat({icon:Icon,label,value,meta,tone}) { return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={18}/></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-meta">{meta}</div></div> }

function TaskRow({task,onToggle,onDelete,detailed=false}) {
  return <div className={`task-row ${task.status==="done"?"task-done":""} ${detailed?"task-detailed":""}`}>
    <button className={`task-check ${task.status==="done"?"checked":""}`} onClick={onToggle} aria-label="Toggle task">{task.status==="done"?<Check size={13}/>:<span/>}</button>
    <div className="task-main"><strong>{task.title}</strong>{detailed&&<div className="task-subline"><span><FolderKanban size={12}/>{task.project}</span><span><span className="owner-dot"/>{task.owner}</span></div>}</div>
    <span className={`priority priority-${task.priority}`}>{task.priority}</span>
    <span className={`task-date ${task.dueDate&&task.dueDate<todayISO()&&task.status!=="done"?"late":""}`}><CalendarDays size={13}/>{dateLabel(task.dueDate)}</span>
    <button className="task-more" onClick={onDelete} aria-label="Delete task"><Trash2 size={15}/></button>
  </div>
}

function NoteCard({note,taskCount,expanded=false,onDelete,onEdit,onOpen}) {
  const bullets = note.summary ? note.summary.split(/(?<=[.!?])\s+/).filter(Boolean) : [];
  return <article className={`note-card ${expanded?"note-expanded":""}`}>
    <button className="note-card-open" onClick={()=>onOpen?.(note)} aria-label={`Open ${note.title} for editing`}>
      <div className="note-card-top"><div className="note-type-icon"><FileText size={17}/></div><span className="note-project">{note.project}</span><span className="note-date">{dateLabel(note.createdAt?.slice(0,10))}</span></div>
      <h3>{note.title}</h3>
      {bullets.length>0?<ul className="summary-bullets">{bullets.map((s,i)=><li key={i}>{s}</li>)}</ul>:<p className="summary-bullets">{note.summary}</p>}
      {expanded&&note.keyPoints?.length>0&&<div className="key-points">{note.keyPoints.slice(0,3).map((k,i)=><span key={i}><span/> {k}</span>)}</div>}
      <div className="note-card-bottom"><span><ListTodo size={13}/>{taskCount} action {taskCount===1?"item":"items"}</span><span className="note-open">Open note <SquarePen size={13}/></span></div>
    </button>
    {(onDelete||onEdit)&&<div className="note-card-actions">{onDelete&&<button className="task-more" onClick={onDelete} aria-label="Delete note"><Trash2 size={15}/></button>}{onEdit&&<button className="task-more" onClick={()=>onEdit(note)} aria-label="Edit note"><SquarePen size={14}/></button>}</div>}
  </article>
}
function EmptyState({icon:Icon,title,text}) { return <div className="empty-state"><div><Icon size={21}/></div><strong>{title}</strong><p>{text}</p></div> }
