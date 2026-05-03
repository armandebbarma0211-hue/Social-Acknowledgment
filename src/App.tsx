import React, { useState, useEffect } from "react";
import { 
  Search, Book as BookIcon, Library, Info, ChevronRight, X, 
  ExternalLink, Download, BookOpen, Sparkles, Wand2, Bookmark, BookmarkCheck,
  Type, Sun, Moon, Minus, Plus, AlignLeft, Maximize2, Minimize2, Play, Pause, FastForward,
  CloudDownload, CheckCircle2, HardDrive, AlignCenter, AlignRight, AlignJustify, Scissors,
  Star, History
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

interface Book {
  id: string;
  volumeInfo: {
    title: string;
    authors?: string[];
    description?: string;
    imageLinks?: {
      thumbnail: string;
    };
    previewLink?: string;
    infoLink?: string;
    categories?: string[];
    publishedDate?: string;
    publisher?: string;
    averageRating?: number;
    ratingsCount?: number;
  };
  accessInfo: {
    webReaderLink?: string;
    pdf?: {
      isAvailable: boolean;
      downloadLink?: string;
    };
    epub?: {
      isAvailable: boolean;
      downloadLink?: string;
    };
    viewability: string;
  };
}

export default function App() {
  const [query, setQuery] = useState("");
  const [books, setBooks] = useState<Book[]>([]);
  const [bookmarks, setBookmarks] = useState<Book[]>(() => {
    const saved = localStorage.getItem("refinebooks_bookmarks") || localStorage.getItem("mukt_bookmarks");
    return saved ? JSON.parse(saved) : [];
  });
  const [downloads, setDownloads] = useState<Book[]>(() => {
    const saved = localStorage.getItem("refinebooks_downloads") || localStorage.getItem("mukt_downloads");
    return saved ? JSON.parse(saved) : [];
  });
  const [loading, setLoading] = useState(false);
  const [startIndex, setStartIndex] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [smartPrompt, setSmartPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    const saved = localStorage.getItem("refinebooks_search_history");
    return saved ? JSON.parse(saved) : [];
  });
  const [showHistory, setShowHistory] = useState(false);

  // Mock database for featured collections
  const MOCK_COLLECTIONS_BOOKS = [
    { 
      id: "mock1", 
      volumeInfo: { 
        title: "The Midnight Library", 
        authors: ["Matt Haig"], 
        description: "Between life and death there is a library, and within that library, the shelves go on forever.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=400" },
        categories: ["Fiction"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "PARTIAL" }
    },
    { 
      id: "mock2", 
      volumeInfo: { 
        title: "Atomic Habits", 
        authors: ["James Clear"], 
        description: "An easy and proven way to build good habits and break bad ones.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1589829085413-56de8ae18c73?auto=format&fit=crop&q=80&w=400" },
        categories: ["Self-Help"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "PARTIAL" }
    },
    { 
      id: "mock3", 
      volumeInfo: { 
        title: "The Psychology of Money", 
        authors: ["Morgan Housel"], 
        description: "Doing well with money isn't necessarily about what you know.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&q=80&w=400" },
        categories: ["Finance"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "PARTIAL" }
    },
    { 
      id: "mock4", 
      volumeInfo: { 
        title: "Beyond Good and Evil", 
        authors: ["Friedrich Nietzsche"], 
        description: "A precursor to existentialism and one of the most influential works of modern philosophy.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1585241936939-be4099591252?auto=format&fit=crop&q=80&w=400" },
        categories: ["Philosophy"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "ALL_PAGES" }
    },
    { 
      id: "mock5", 
      volumeInfo: { 
        title: "The Metamorphosis", 
        authors: ["Franz Kafka"], 
        description: "The story of a man who wakes up to find himself transformed into a giant insect.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=400" },
        categories: ["Classic"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "ALL_PAGES" }
    },
    { 
      id: "mock6", 
      volumeInfo: { 
        title: "Meditations", 
        authors: ["Marcus Aurelius"], 
        description: "The private reflections of the Stoic emperor of Rome.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&q=80&w=400" },
        categories: ["Philosophy"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "ALL_PAGES" }
    },
    { 
      id: "mock7", 
      volumeInfo: { 
        title: "Sapiens", 
        authors: ["Yuval Noah Harari"], 
        description: "A brief history of humankind.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&q=80&w=400" },
        categories: ["History"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "PARTIAL" }
    },
    { 
      id: "mock8", 
      volumeInfo: { 
        title: "Deep Work", 
        authors: ["Cal Newport"], 
        description: "Rules for focused success in a distracted world.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1506784919140-349079361a38?auto=format&fit=crop&q=80&w=400" },
        categories: ["Productivity"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "PARTIAL" }
    },
    { 
      id: "mock9", 
      volumeInfo: { 
        title: "Frankenstein", 
        authors: ["Mary Shelley"], 
        description: "The classic tale of the scientist who created a monster.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1604868189265-219ba7bf742c?auto=format&fit=crop&q=80&w=400" },
        categories: ["Horror"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "ALL_PAGES" }
    },
    { 
      id: "mock10", 
      volumeInfo: { 
        title: "The Alchemist", 
        authors: ["Paulo Coelho"], 
        description: "A fable about following your dream.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&q=80&w=400" },
        categories: ["Fiction"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "PARTIAL" }
    },
    { 
      id: "mock11", 
      volumeInfo: { 
        title: "The Art of War", 
        authors: ["Sun Tzu"], 
        description: "The ancient Chinese military treatise.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&q=80&w=400" },
        categories: ["Strategy"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "ALL_PAGES" }
    },
    { 
      id: "mock12", 
      volumeInfo: { 
        title: "The Republic", 
        authors: ["Plato"], 
        description: "Plato's most famous and influential work.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&q=80&w=400" },
        categories: ["Philosophy"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "ALL_PAGES" }
    },
    { 
      id: "mock13", 
      volumeInfo: { 
        title: "Dracula", 
        authors: ["Bram Stoker"], 
        description: "The legendary vampire novel.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1535905548681-34751f33f019?auto=format&fit=crop&q=80&w=400" },
        categories: ["Classic Horror"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "ALL_PAGES" }
    },
    { 
      id: "mock14", 
      volumeInfo: { 
        title: "Man's Search for Meaning", 
        authors: ["Viktor Frankl"], 
        description: "Psychiatrist Viktor Frankl's memoir of his experiences in Nazi concentration camps.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1516979187457-637abb4f9353?auto=format&fit=crop&q=80&w=400" },
        categories: ["Psychology"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "PARTIAL" }
    },
    { 
      id: "mock15", 
      volumeInfo: { 
        title: "Brave New World", 
        authors: ["Aldous Huxley"], 
        description: "A dystopian novel depicting a society of genetic engineering.",
        imageLinks: { thumbnail: "https://images.unsplash.com/photo-1541963463532-d68292c34b19?auto=format&fit=crop&q=80&w=400" },
        categories: ["Dystopian"]
      },
      accessInfo: { webReaderLink: "https://books.google.com", viewability: "PARTIAL" }
    }
  ];

  // Reader Settings
  const [isReaderMode, setIsReaderMode] = useState(false);
  const [readerTheme, setReaderTheme] = useState('cream');
  const [fontSize, setFontSize] = useState(20);
  const [lineHeight, setLineHeight] = useState(1.6);
  const [textAlign, setTextAlign] = useState<'left' | 'center' | 'right' | 'justify'>('justify');
  const [hyphenation, setHyphenation] = useState(true);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [readingProgress, setReadingProgress] = useState(0);
  
  // Auto-scroll state
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(1); // 1-10 speed

  const readerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    let scrollInterval: ReturnType<typeof setInterval> | null = null;
    
    if (isAutoScrolling && readerRef.current) {
      scrollInterval = setInterval(() => {
        if (readerRef.current) {
          readerRef.current.scrollTop += scrollSpeed * 0.5;
        }
      }, 30);
    }

    return () => {
      if (scrollInterval) clearInterval(scrollInterval);
    };
  }, [isAutoScrolling, scrollSpeed]);

  useEffect(() => {
    const handleScroll = () => {
      if (readerRef.current) {
        const { scrollTop, scrollHeight, clientHeight } = readerRef.current;
        const totalHeight = scrollHeight - clientHeight;
        if (totalHeight > 0) {
          const progress = (scrollTop / totalHeight) * 100;
          setReadingProgress(progress);
        }
      }
    };

    const currentRef = readerRef.current;
    if (isReaderMode && currentRef) {
      currentRef.addEventListener('scroll', handleScroll);
      handleScroll();
    }

    return () => {
      if (currentRef) {
        currentRef.removeEventListener('scroll', handleScroll);
      }
    };
  }, [isReaderMode]);

  const [activeTab, setActiveTab] = useState<'explorer' | 'library' | 'collections' | 'offline'>('explorer');
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => {
      setIsOnline(false);
      setActiveTab('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Curated categories from images
  const stacks = [
    { name: "Psychology 101", query: "subject:psychology", icon: <Type className="w-4 h-4" /> },
    { name: "Philosophy Stack", query: "subject:philosophy", icon: <AlignLeft className="w-4 h-4" /> },
    { name: "Personal Growth", query: "Atomic Habits Deep Work productivity", icon: <Sparkles className="w-4 h-4" /> },
    { name: "Social Science", query: "subject:social_science", icon: <Library className="w-4 h-4" /> },
    { name: "Classic Horror", query: "subject:horror classics", icon: <Sun className="w-4 h-4" /> },
    { name: "Gothic Literature", query: "gothic horror mystery", icon: <Moon className="w-4 h-4" /> },
    { name: "World History", query: "subject:history world war", icon: <BookIcon className="w-4 h-4" /> },
    { name: "Human Behavior", query: "laws of human nature robert greene", icon: <Sparkles className="w-4 h-4" /> },
  ];

  useEffect(() => {
    localStorage.setItem("refinebooks_bookmarks", JSON.stringify(bookmarks));
  }, [bookmarks]);

  useEffect(() => {
    localStorage.setItem("refinebooks_downloads", JSON.stringify(downloads));
  }, [downloads]);

  useEffect(() => {
    localStorage.setItem("refinebooks_search_history", JSON.stringify(searchHistory));
  }, [searchHistory]);

  const addToHistory = (term: string) => {
    if (!term.trim()) return;
    setSearchHistory(prev => {
      const filtered = prev.filter(h => h.toLowerCase() !== term.toLowerCase());
      return [term, ...filtered].slice(0, 8); // Keep last 8 searches
    });
  };

  const clearHistory = () => {
    setSearchHistory([]);
  };

  const toggleBookmark = (book: Book, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const isBookmarked = bookmarks.some((b) => b.id === book.id);
    if (isBookmarked) {
      setBookmarks(bookmarks.filter((b) => b.id !== book.id));
    } else {
      setBookmarks([...bookmarks, book]);
    }
  };

  const toggleDownload = (book: Book, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const isDownloaded = downloads.some((b) => b.id === book.id);
    if (isDownloaded) {
      setDownloads(downloads.filter((b) => b.id !== book.id));
    } else {
      setDownloads([...downloads, book]);
    }
  };

  const isBookmarked = (bookId: string) => bookmarks.some((b) => b.id === bookId);
  const isDownloaded = (bookId: string) => downloads.some((b) => b.id === bookId);

  const searchBooks = async (searchTerm: string, e?: React.FormEvent, isLoadMore = false) => {
    if (e) e.preventDefault();
    if (!searchTerm.trim()) return;

    setLoading(true);
    if (!isLoadMore) {
      setIsSearching(true);
      setShowBookmarks(false);
      setActiveTab('explorer');
      setStartIndex(0);
      addToHistory(searchTerm);
      setShowHistory(false);
    }

    try {
      const currentStart = isLoadMore ? startIndex + 40 : 0;
      const response = await fetch(
        `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(searchTerm)}&filter=free-ebooks&maxResults=40&startIndex=${currentStart}`
      );
      const data = await response.json();
      const newItems = data.items || [];
      
      if (isLoadMore) {
        setBooks(prev => [...prev, ...newItems]);
        setStartIndex(currentStart);
      } else {
        setBooks(newItems);
        setTotalItems(data.totalItems || 0);
      }
    } catch (error) {
      console.error("Error fetching books:", error);
    } finally {
      setLoading(false);
    }
  };

  const downloadAllVisible = () => {
    const newDownloads = [...downloads];
    let added = 0;
    books.forEach(book => {
      if (!newDownloads.some(d => d.id === book.id)) {
        newDownloads.push(book);
        added++;
      }
    });
    if (added > 0) {
      setDownloads(newDownloads);
      // Optional: Visual feedback could be added here
    }
  };

  const getSmartRecommendation = async () => {
    if (!smartPrompt.trim()) return;
    setAiLoading(true);
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `The user wants to find free books based on this request in Hinglish/English: "${smartPrompt}". 
        Please provide ONE specific book title or a highly targeted search term (e.g. "Munshi Premchand stories" or "The Great Gatsby"). 
        Just output the search term, nothing else.`,
      });
      const suggestedTerm = response.text || "";
      setQuery(suggestedTerm.trim());
      searchBooks(suggestedTerm.trim());
    } catch (error) {
      console.error("AI Error:", error);
    } finally {
      setAiLoading(false);
    }
  };

  // Initial popular search or featured
  useEffect(() => {
    const fetchInitial = async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `https://www.googleapis.com/books/v1/volumes?q=subject:fiction&filter=free-ebooks&maxResults=10`
        );
        const data = await response.json();
        setBooks(data.items || []);
      } catch (error) {
        console.error("Initial fetch error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchInitial();
  }, []);

  return (
    <div className="min-h-screen text-[#1a1a1a] font-sans selection:bg-[#5A5A40] selection:text-white">
      {/* Background Decor */}
      <div className="fixed inset-0 pointer-events-none opacity-20 z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#5A5A40] blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#8B8B6B] blur-[120px] rounded-full"></div>
      </div>

      {/* Offline Status Banner */}
      <AnimatePresence>
        {!isOnline && (
          <motion.div 
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] bg-orange-600 text-white px-8 py-3 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] shadow-[0_20px_50px_rgba(234,88,12,0.4)] flex items-center gap-4 border border-white/20"
          >
            <div className="w-2 h-2 rounded-full bg-white animate-pulse"></div>
            Network Dikkat: Abhi aap Offline hain
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-[#f5f5f0]/80 backdrop-blur-md border-b border-[#1a1a1a]/10 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" 
            onClick={() => {
              setIsSearching(false);
              setShowBookmarks(false);
              setQuery("");
            }}
          >
            <BookIcon className="w-8 h-8 text-[#5A5A40]" />
            <h1 className="text-2xl font-bold tracking-tight serif uppercase">The RefineBooks</h1>
          </div>
          
          <div className="hidden md:flex items-center gap-8 text-sm font-medium uppercase tracking-widest text-[#1a1a1a]/60">
            <button 
              onClick={() => {
                setShowBookmarks(false);
                setIsSearching(false);
                setActiveTab('explorer');
              }} 
              className={`transition-colors ${activeTab === 'explorer' && !showBookmarks ? 'text-[#5A5A40]' : 'hover:text-[#5A5A40]'}`}
            >
              Explorer
            </button>
            <button 
              onClick={() => {
                setActiveTab('collections');
                setShowBookmarks(false);
              }}
              className={`transition-colors ${activeTab === 'collections' ? 'text-[#5A5A40]' : 'hover:text-[#5A5A40]'}`}
            >
              Collections
            </button>
            <button 
              onClick={() => {
                setShowBookmarks(true);
                setActiveTab('library');
              }} 
              className={`flex items-center gap-2 transition-colors ${showBookmarks && activeTab === 'library' ? 'text-[#5A5A40]' : 'hover:text-[#5A5A40]'}`}
            >
              <Library className="w-4 h-4" />
              RefineLibrary
            </button>
            <button 
              onClick={() => {
                setActiveTab('offline');
                setShowBookmarks(false);
              }} 
              className={`flex items-center gap-2 transition-colors ${activeTab === 'offline' ? 'text-[#5A5A40]' : 'hover:text-[#5A5A40]'}`}
            >
              <HardDrive className="w-4 h-4" />
              Offline
            </button>
          </div>

          <div className="flex items-center gap-4">
             <div className={`hidden sm:flex items-center bg-[#1a1a1a]/5 rounded-full px-4 py-2 border border-[#1a1a1a]/10 group focus-within:ring-2 focus-within:ring-[#5A5A40]/20 transition-all ${!isOnline ? 'opacity-20 pointer-events-none' : ''}`}>
                <Sparkles className="w-4 h-4 text-[#5A5A40] mr-2" />
                <input 
                  type="text" 
                  placeholder="AI Recommendation..."
                  className="bg-transparent border-none outline-none text-xs font-semibold tracking-wider w-40 placeholder:text-[#1a1a1a]/30"
                  value={smartPrompt}
                  onChange={(e) => setSmartPrompt(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && getSmartRecommendation()}
                  disabled={!isOnline}
                />
                <button 
                  onClick={getSmartRecommendation}
                  disabled={aiLoading || !isOnline}
                  className="ml-2 hover:bg-[#5A5A40]/10 p-1 rounded-full text-[#5A5A40] transition-colors disabled:opacity-30"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                </button>
             </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 py-12">
        {activeTab === 'collections' && (
          <section className={`py-12 ${!isOnline ? 'opacity-40 pointer-events-none grayscale' : ''}`}>
            <div className="mb-20 text-center">
              <h2 className="text-5xl font-light serif mb-6 tracking-tight">Millions of <span className="italic">Pustakein</span> to Explore</h2>
              <p className="text-[#1a1a1a]/40 uppercase tracking-[0.3em] font-bold text-xs">Dive into Darshan, Manovigyan, and Sahitya</p>
            </div>
            
            {/* Quick Stacks */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-24">
              {stacks.map((stack, idx) => (
                <motion.div 
                  key={stack.name}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.1 }}
                  onClick={() => {
                    setQuery(stack.name);
                    searchBooks(stack.query);
                  }}
                  className="bg-white/60 backdrop-blur-sm p-6 rounded-3xl border border-[#1a1a1a]/5 shadow-sm hover:shadow-xl hover:-translate-y-2 transition-all cursor-pointer group flex items-center gap-4"
                >
                  <div className="w-12 h-12 bg-[#5A5A40]/10 rounded-2xl flex items-center justify-center text-[#5A5A40] group-hover:bg-[#5A5A40] group-hover:text-white transition-colors">
                    {stack.icon}
                  </div>
                  <h3 className="text-sm font-bold serif uppercase tracking-tight">{stack.name}</h3>
                </motion.div>
              ))}
            </div>

            {/* Featured Collection Books */}
            <div className="mb-12 flex items-center justify-between">
              <h3 className="text-3xl font-semibold serif tracking-tight">Featured Collection</h3>
              <div className="h-[1px] flex-1 mx-8 bg-[#1a1a1a]/10"></div>
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#1a1a1a]/40">Local Archive</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-y-12 gap-x-8">
              {MOCK_COLLECTIONS_BOOKS.map((book, index) => (
                <motion.div
                  key={book.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="group"
                >
                  <div className="relative mb-6">
                    <div className="aspect-[2/3] bg-white rounded-2xl overflow-hidden shadow-sm group-hover:shadow-2xl transition-all duration-500 border border-[#1a1a1a]/5">
                      <img 
                        src={book.volumeInfo.imageLinks.thumbnail} 
                        alt={book.volumeInfo.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <button 
                          onClick={() => setSelectedBook(book as any)}
                          className="bg-white text-[#1a1a1a] px-6 py-2.5 rounded-full font-bold uppercase tracking-widest text-[10px] hover:scale-110 transition-transform shadow-2xl"
                        >
                          Read Now
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-[10px] uppercase tracking-widest line-clamp-1">{book.volumeInfo.title}</h4>
                    <p className="text-[10px] text-[#1a1a1a]/40 italic serif line-clamp-1">{book.volumeInfo.authors[0]}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Special Image-Inspired Collections */}
            <div className="mt-20 grid grid-cols-1 md:grid-cols-2 gap-8">
               <div className="bg-[#1a1a1a] text-white p-12 rounded-[3rem] overflow-hidden relative group cursor-pointer" onClick={() => searchBooks("mastering productivity discipline financial freedom")}>
                  <div className="absolute top-0 right-0 w-64 h-64 bg-[#5A5A40] blur-[100px] opacity-20 group-hover:opacity-40 transition-opacity"></div>
                  <h3 className="text-3xl font-bold serif mb-4 italic tracking-tight">50 Books to Master 10 Skills</h3>
                  <p className="text-white/50 text-sm mb-8 max-w-sm">From Personal Finance to Critical Thinking. A handpicked stack for the lifelong learner.</p>
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] bg-white/10 px-4 py-2 rounded-lg">Explore Stack</span>
               </div>
               <div className="bg-white text-[#1a1a1a] p-12 rounded-[3rem] border border-[#1a1a1a]/10 overflow-hidden relative group cursor-pointer" onClick={() => searchBooks("Stoicism Meditations Nietzsche philosophy beginners")}>
                  <div className="absolute bottom-0 right-0 w-64 h-64 bg-[#5A5A40]/10 blur-[100px] opacity-20 group-hover:opacity-40 transition-opacity"></div>
                  <h3 className="text-3xl font-bold serif mb-4 italic tracking-tight">The /lit/ Philosophy Deep-Dive</h3>
                  <p className="text-[#1a1a1a]/40 text-sm mb-8 max-w-sm">From Aristotle to Post-Modernism. The ultimate guide to human thought.</p>
                  <span className="text-[10px] font-black uppercase tracking-[0.3em] bg-[#1a1a1a] text-white px-4 py-2 rounded-lg">Explore Stack</span>
               </div>
            </div>
          </section>
        )}

        {/* Hero / Search Section */}
        {(activeTab === 'explorer') && (
          <section className={`transition-all duration-700 ${isSearching ? 'py-4' : 'py-20 text-center'} ${!isOnline ? 'opacity-40 pointer-events-none grayscale' : ''}`}>
          <AnimatePresence mode="wait">
          {!isSearching && (
            <motion.div
              key="hero"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.8 }}
            >
              <h2 className="text-6xl md:text-8xl font-light serif leading-tight tracking-tight mb-8">
                Gyan ka <span className="italic font-normal">Sagar</span>, <br />
                Sabke Liye <span className="text-[#5A5A40]">Refined</span>.
              </h2>
              <p className="text-lg text-[#1a1a1a]/60 max-w-2xl mx-auto mb-12 font-sans font-medium">
                Puri duniya ki best free books ab ek hi jagah. Millions of public domain 
                ebooks explore karein aur padhein.
              </p>
            </motion.div>
          )}
          </AnimatePresence>

          <motion.form 
            layout
            onSubmit={(e) => searchBooks(query, e)}
            className={`max-w-2xl mx-auto relative ${isSearching ? 'mb-12' : ''}`}
          >
            <div className="relative group">
              <input
                type="text"
                placeholder="Title, Author ya Category search karein..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setShowHistory(true)}
                onBlur={() => setTimeout(() => setShowHistory(false), 200)}
                className="w-full bg-white border border-[#1a1a1a]/10 rounded-2xl px-14 py-5 text-lg focus:outline-none focus:ring-4 focus:ring-[#5A5A40]/10 focus:border-[#5A5A40]/30 transition-all shadow-xl shadow-[#1a1a1a]/5 hover:border-[#1a1a1a]/20"
              />
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-[#1a1a1a]/30 group-focus-within:text-[#5A5A40] transition-colors" />
              <button 
                type="submit"
                disabled={loading}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-[#5A5A40] text-white px-6 py-2.5 rounded-xl font-medium hover:bg-[#4a4a35] transition-all disabled:opacity-50 shadow-lg shadow-[#5A5A40]/20 active:scale-95"
              >
                {loading ? "Sadhanshil..." : "Khojein"}
              </button>

              {/* Search History Dropdown */}
              <AnimatePresence>
                {showHistory && searchHistory.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.95 }}
                    className="absolute top-full left-0 right-0 mt-2 bg-white border border-[#1a1a1a]/10 rounded-2xl shadow-2xl z-[60] overflow-hidden"
                  >
                    <div className="p-4 border-b border-[#1a1a1a]/5 flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1a1a1a]/30">Recent Searches</span>
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          clearHistory();
                        }}
                        className="text-[9px] font-black uppercase tracking-widest text-red-600/60 hover:text-red-600 transition-colors"
                      >
                        Clear All
                      </button>
                    </div>
                    <div className="max-h-60 overflow-y-auto">
                      {searchHistory.map((term, i) => (
                        <button
                          key={term + i}
                          type="button"
                          onClick={() => {
                            setQuery(term);
                            searchBooks(term);
                          }}
                          className="w-full flex items-center gap-4 px-4 py-3 hover:bg-[#1a1a1a]/5 transition-colors text-left"
                        >
                          <History className="w-4 h-4 text-[#1a1a1a]/30" />
                          <span className="text-sm font-medium">{term}</span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Genre Explorer */}
            {!isSearching && !showBookmarks && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
                className="mt-12 flex flex-col items-center"
              >
                <div className="flex items-center gap-3 mb-6 opacity-30">
                  <div className="h-[1px] w-12 bg-current"></div>
                  <span className="text-[10px] font-black uppercase tracking-[0.4em]">Exploration Branches</span>
                  <div className="h-[1px] w-12 bg-current"></div>
                </div>
                <div className="flex flex-wrap justify-center gap-2 max-w-4xl">
                  {[
                    { label: "Horror", query: "subject:horror" },
                    { label: "History", query: "subject:history" },
                    { label: "Philosophy", query: "subject:philosophy" },
                    { label: "Psychology", query: "subject:psychology" },
                    { label: "Ethics", query: "subject:ethics" },
                    { label: "World War", query: "World War history" },
                    { label: "Mysticism", query: "subject:religion" },
                    { label: "Sociology", query: "subject:sociology" },
                    { label: "Political Science", query: "subject:political_science" },
                    { label: "Classic Horror", query: "Gothic horror books" }
                  ].map(genre => (
                    <button 
                      key={genre.label}
                      onClick={() => {
                        setQuery(genre.label);
                        searchBooks(genre.query);
                      }}
                      className="text-[9px] font-black uppercase tracking-widest px-4 py-2 bg-[#1a1a1a]/5 hover:bg-[#5A5A40] hover:text-white rounded-lg transition-all"
                    >
                      {genre.label}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.form>
        </section>
      )}

      {/* Results / Discovery */}
        {(activeTab === 'explorer' || activeTab === 'library' || activeTab === 'offline') && (
          <section className={(activeTab === 'library' || activeTab === 'offline') ? 'py-12' : ''}>
          <div className="flex items-center justify-between mb-12">
            <div className="flex items-baseline gap-4">
              <h3 className="text-3xl font-semibold serif tracking-tight">
                {activeTab === 'library' ? "Aapki Library" : activeTab === 'offline' ? "Offline Pustakein" : (query && isSearching ? `"${query}" results` : "Explore Collections")}
              </h3>
              {loading && <div className="w-2 h-2 rounded-full bg-[#5A5A40] animate-pulse"></div>}
            </div>
            <div className="flex items-center gap-4">
              {activeTab === 'explorer' && books.length > 0 && (
                <button 
                  onClick={downloadAllVisible}
                  className="hidden sm:flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] bg-[#5A5A40]/10 text-[#5A5A40] px-4 py-2 rounded-xl hover:bg-[#5A5A40] hover:text-white transition-all shadow-sm"
                >
                  <CloudDownload className="w-3.5 h-3.5" />
                  Get All Visible
                </button>
              )}
              {(isSearching || showBookmarks || activeTab === 'offline') && (
                <button 
                  onClick={() => {
                  setIsSearching(false);
                  setShowBookmarks(false);
                  setActiveTab('explorer');
                  setQuery("");
                }}
                className="text-xs font-bold uppercase tracking-[0.2em] text-[#1a1a1a]/40 hover:text-[#1a1a1a] transition-colors flex items-center gap-2 group"
              >
                Reset <X className="w-3 h-3 group-hover:rotate-90 transition-transform" />
              </button>
            )}
          </div>
        </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-y-12 gap-x-8">
            {(activeTab === 'library' ? bookmarks : activeTab === 'offline' ? downloads : books).map((book, index) => (
              <motion.div
                key={book.id + index}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: (index % 40) * 0.05, type: "spring", stiffness: 100 }}
                whileHover={{ y: -12 }}
                className="group cursor-pointer"
                onClick={() => setSelectedBook(book)}
              >
                <div className="relative">
                   <div className="aspect-[2/3] bg-white rounded-2xl overflow-hidden shadow-sm group-hover:shadow-2xl transition-all duration-500 relative border border-[#1a1a1a]/5">
                    {book.volumeInfo.imageLinks?.thumbnail ? (
                      <img 
                        src={book.volumeInfo.imageLinks.thumbnail.replace('http:', 'https:')} 
                        alt={book.volumeInfo.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#f5f5f0] to-white italic font-serif">
                        <BookIcon className="w-10 h-10 text-[#5A5A40]/20 mb-4" />
                        <span className="text-xs font-bold uppercase tracking-widest opacity-30 leading-tight">{book.volumeInfo.title}</span>
                      </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 py-8 px-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent translate-y-full group-hover:translate-y-0 transition-transform duration-500 flex flex-col items-center gap-4">
                      <div className="bg-white text-[#1a1a1a] p-3 rounded-full hover:scale-110 transition-transform shadow-xl">
                        <BookOpen className="w-6 h-6" />
                      </div>
                      <span className="text-[10px] text-white uppercase tracking-[0.3em] font-bold">Padhna shuru karein</span>
                    </div>
                  </div>
                  
                  {/* Floating badge if category exists */}
                  {book.volumeInfo.categories?.[0] && !isDownloaded(book.id) && (
                    <div className="absolute -top-3 -right-3 bg-[#5A5A40] text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-lg border-2 border-[#f5f5f0] z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                      {book.volumeInfo.categories[0].split(/[ /]/)[0]}
                    </div>
                  )}

                  {/* Offline Badge */}
                  {isDownloaded(book.id) && (
                    <div className="absolute -top-3 -right-3 bg-green-600 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-lg border-2 border-[#f5f5f0] z-20 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Offline
                    </div>
                  )}

                  {/* Bookmark Button */}
                  <button 
                    onClick={(e) => toggleBookmark(book, e)}
                    className={`absolute bottom-3 right-3 p-2 rounded-lg backdrop-blur-md transition-all shadow-lg z-30 ${
                      isBookmarked(book.id) 
                        ? 'bg-[#5A5A40] text-white' 
                        : 'bg-white/80 text-[#1a1a1a]/40 hover:text-[#5A5A40] group-hover:translate-y-0 translate-y-2 opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {isBookmarked(book.id) ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                  </button>
                </div>
                
                <div className="mt-6 space-y-1">
                  <h4 className="font-bold text-xs line-clamp-1 group-hover:text-[#5A5A40] transition-colors tracking-[0.1em] uppercase">
                    {book.volumeInfo.title}
                  </h4>
                  <p className="text-xs text-[#1a1a1a]/40 line-clamp-1 font-serif italic">
                    {book.volumeInfo.authors?.join(", ") || "Unknown Author"}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          {!loading && books.length === 0 && activeTab === 'explorer' && (
            <div className="py-32 text-center text-[#1a1a1a]/20">
              <div className="w-24 h-24 bg-[#1a1a1a]/5 rounded-full flex items-center justify-center mx-auto mb-8 border-2 border-dashed border-[#1a1a1a]/10">
                <Search className="w-10 h-10 opacity-40" />
              </div>
              <p className="text-2xl font-serif italic mb-2">Kuch nahi mila...</p>
              <p className="text-sm uppercase tracking-widest font-bold">Try searching for classics like "Premchand" or "Philosophy".</p>
            </div>
          )}

          {!loading && downloads.length === 0 && activeTab === 'offline' && (
            <div className="py-32 text-center text-[#1a1a1a]/20">
              <div className="w-24 h-24 bg-[#1a1a1a]/5 rounded-full flex items-center justify-center mx-auto mb-8 border-2 border-dashed border-[#1a1a1a]/10">
                <CloudDownload className="w-10 h-10 opacity-40" />
              </div>
              <p className="text-2xl font-serif italic mb-2">Offline Pustakein nahi hain...</p>
              <p className="text-sm uppercase tracking-widest font-bold">Kisi bhi kitab par jaakar "Download" icon par click karein.</p>
            </div>
          )}

          {/* Load More Button */}
          {!loading && activeTab === 'explorer' && books.length > 0 && books.length < totalItems && (
            <div className="mt-20 flex justify-center">
              <button 
                onClick={() => searchBooks(query, undefined, true)}
                className="group relative flex items-center gap-4 bg-white border border-[#1a1a1a]/10 px-12 py-6 rounded-[2rem] font-black uppercase tracking-[0.3em] text-xs shadow-xl hover:shadow-2xl hover:border-[#5A5A40]/30 hover:-translate-y-1 transition-all active:translate-y-0"
              >
                <div className="w-8 h-8 bg-[#5A5A40]/10 rounded-full flex items-center justify-center group-hover:bg-[#5A5A40] group-hover:text-white transition-colors">
                  <Plus className="w-4 h-4" />
                </div>
                Aur Pustakein Dekhein
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 text-[8px] opacity-20 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                  Showing {books.length} of {totalItems} items
                </div>
              </button>
            </div>
          )}
        </section>
      )}
      </main>

      {/* Book Details Modal */}
      <AnimatePresence>
        {selectedBook && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-10"
          >
            <div 
              className="absolute inset-0 bg-[#1a1a1a]/80 backdrop-blur-md"
              onClick={() => setSelectedBook(null)}
            ></div>
            
            <motion.div
              layoutId={`book-${selectedBook.id}`}
              initial={{ scale: 0.9, opacity: 0, y: 40 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 40 }}
              className="relative w-full max-w-5xl bg-[#f5f5f0] rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col lg:flex-row max-h-[90vh] border border-white/20"
            >
              <button 
                onClick={() => setSelectedBook(null)}
                className="absolute right-8 top-8 z-10 p-3 bg-white hover:bg-[#1a1a1a] hover:text-white rounded-full transition-all shadow-xl active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Book Cover Side */}
              <div className="w-full lg:w-5/12 p-10 flex items-center justify-center bg-gradient-to-br from-[#5A5A40]/10 to-transparent relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
                   <div className="absolute top-10 left-10 w-24 h-24 border border-[#5A5A40] rounded-full"></div>
                   <div className="absolute bottom-20 right-10 w-48 h-48 border border-[#5A5A40] rounded-full"></div>
                </div>
                
                <div className="w-full max-w-[320px] aspect-[2/3] shadow-[0_50px_100px_-20px_rgba(0,0,0,0.5)] rounded-2xl overflow-hidden relative group">
                  {selectedBook.volumeInfo.imageLinks?.thumbnail ? (
                    <img 
                      src={selectedBook.volumeInfo.imageLinks.thumbnail.replace('http:', 'https:')} 
                      alt={selectedBook.volumeInfo.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-white flex flex-col items-center justify-center p-12 text-center italic font-serif">
                      <BookIcon className="w-16 h-16 text-[#5A5A40]/20 mb-6" />
                      <span className="text-sm font-bold uppercase tracking-[0.2em] opacity-40">{selectedBook.volumeInfo.title}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Info Side */}
              <div className="w-full lg:w-7/12 p-8 md:p-14 overflow-y-auto bg-white/50 backdrop-blur-sm self-stretch">
                <div className="flex flex-wrap gap-3 mb-8">
                  {selectedBook.volumeInfo.categories?.slice(0, 2).map(cat => (
                    <span key={cat} className="text-[10px] uppercase tracking-[0.2em] font-black bg-[#5A5A40] text-white px-3 py-1.5 rounded-lg shadow-sm">
                      {cat}
                    </span>
                  ))}
                  <span className="text-[10px] uppercase tracking-[0.2em] font-black bg-emerald-500 text-white px-3 py-1.5 rounded-lg shadow-sm">
                    RefineBooks Preview
                  </span>
                </div>
                
                <h2 className="text-4xl md:text-5xl font-bold serif leading-[1.1] mb-4 uppercase tracking-tighter text-[#1a1a1a]">
                  {selectedBook.volumeInfo.title}
                </h2>

                {/* Ratings and Reviews */}
                {(selectedBook.volumeInfo.averageRating || selectedBook.volumeInfo.ratingsCount) && (
                  <div className="flex items-center gap-4 mb-4">
                    {selectedBook.volumeInfo.averageRating && (
                      <div className="flex items-center gap-1 bg-[#5A5A40]/5 px-3 py-1.5 rounded-full border border-[#5A5A40]/10">
                        <Star className="w-3.5 h-3.5 fill-[#5A5A40] text-[#5A5A40]" />
                        <span className="text-xs font-black tracking-widest text-[#5A5A40]">{selectedBook.volumeInfo.averageRating}</span>
                      </div>
                    )}
                    {selectedBook.volumeInfo.ratingsCount && (
                      <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-[#1a1a1a]/40">
                        ({selectedBook.volumeInfo.ratingsCount} reviews)
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-3 mb-10">
                   <div className="w-10 h-[1px] bg-[#5A5A40]/40"></div>
                   <p className="text-lg md:text-xl italic text-[#1a1a1a]/50 font-serif">
                     by {selectedBook.volumeInfo.authors?.join(", ") || "Unknown Author"}
                   </p>
                </div>

                <div className="mb-12">
                   <h5 className="text-[10px] uppercase tracking-[0.3em] font-black text-[#1a1a1a]/30 mb-4 italic">Sankshep (Description)</h5>
                   <div className="prose prose-stone">
                      <p className="text-[#1a1a1a]/80 leading-relaxed font-sans text-lg first-letter:text-5xl first-letter:font-serif first-letter:mr-2 first-letter:float-left first-letter:text-[#5A5A40] first-letter:leading-none">
                        {selectedBook.volumeInfo.description?.replace(/<[^>]*>?/gm, '') || "Yeh ek anmol kitaab hai jiske baare mein adhik jaankari uplabdh nahi hai, par iska gyan amar hai."}
                      </p>
                   </div>
                </div>

                {/* Additional Stats */}
                <div className="grid grid-cols-2 gap-8 mb-12 border-y border-[#1a1a1a]/5 py-8">
                   <div>
                      <span className="block text-[10px] uppercase tracking-widest font-black text-[#1a1a1a]/30 mb-1">Publisher</span>
                      <span className="font-bold text-sm tracking-tight">{selectedBook.volumeInfo.publisher || "Public Domain"}</span>
                   </div>
                   <div>
                      <span className="block text-[10px] uppercase tracking-widest font-black text-[#1a1a1a]/30 mb-1">Year</span>
                      <span className="font-bold text-sm tracking-tight">{selectedBook.volumeInfo.publishedDate?.split('-')[0] || "N/A"}</span>
                   </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4">
                  {selectedBook.accessInfo.webReaderLink && (
                    <a 
                      onClick={() => setIsReaderMode(true)}
                      className="flex-[2] flex items-center justify-center gap-3 bg-[#1a1a1a] text-white px-8 py-5 rounded-2xl font-black uppercase tracking-[0.2em] text-xs hover:bg-[#5A5A40] transition-all shadow-xl shadow-black/20 hover:-translate-y-1 active:translate-y-0 cursor-pointer"
                    >
                      <BookOpen className="w-5 h-5" />
                      Reader Mode
                    </a>
                  )}
                  
                  <button 
                    onClick={() => toggleBookmark(selectedBook)}
                    className={`flex-1 flex items-center justify-center gap-3 border-2 px-8 py-5 rounded-2xl font-black uppercase tracking-[0.2em] text-xs transition-all shadow-sm hover:shadow-xl hover:-translate-y-1 ${
                      isBookmarked(selectedBook.id)
                        ? 'bg-[#5A5A40] border-[#5A5A40] text-white'
                        : 'border-[#1a1a1a]/5 bg-white/50 text-[#1a1a1a] hover:bg-[#1a1a1a] hover:text-white'
                    }`}
                  >
                    {isBookmarked(selectedBook.id) ? (
                      <>
                        <BookmarkCheck className="w-5 h-5" />
                        Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-5 h-5" />
                        Save
                      </>
                    )}
                  </button>

                  <button 
                    onClick={(e) => toggleDownload(selectedBook, e)}
                    className={`p-5 rounded-2xl border-2 transition-all shadow-sm hover:shadow-xl hover:-translate-y-1 ${
                      isDownloaded(selectedBook.id)
                        ? 'bg-green-600 border-green-600 text-white'
                        : 'border-[#1a1a1a]/5 bg-white/50 text-[#1a1a1a] hover:bg-[#1a1a1a] hover:text-white'
                    }`}
                    title={isDownloaded(selectedBook.id) ? "Offline Available" : "Download for Offline"}
                  >
                    {isDownloaded(selectedBook.id) ? <CheckCircle2 className="w-5 h-5" /> : <CloudDownload className="w-5 h-5" />}
                  </button>
                </div>
                
                <div className="flex items-center gap-6 mt-10 opacity-40">
                    {selectedBook.accessInfo.pdf?.isAvailable && (
                       <a href={selectedBook.accessInfo.pdf.downloadLink || selectedBook.volumeInfo.infoLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-[#5A5A40] transition-colors">
                          <Download className="w-4 h-4" /> <span className="text-[10px] font-black uppercase tracking-widest">PDF Download</span>
                       </a>
                    )}
                    {selectedBook.accessInfo.epub?.isAvailable && (
                       <a href={selectedBook.accessInfo.epub.downloadLink || selectedBook.volumeInfo.infoLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-[#5A5A40] transition-colors">
                          <Download className="w-4 h-4" /> <span className="text-[10px] font-black uppercase tracking-widest">EPUB Download</span>
                       </a>
                    )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reader Mode Overlay */}
      <AnimatePresence>
        {isReaderMode && selectedBook && (
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className={`fixed inset-0 z-[200] flex flex-col font-serif theme-${readerTheme} transition-colors duration-500`}
          >
            {/* Reader Navbar */}
            <nav className="flex items-center justify-between px-8 py-6 border-b border-black/5">
              <div className="flex items-center gap-6">
                <button 
                  onClick={() => setIsReaderMode(false)}
                  className="p-2 hover:bg-black/5 rounded-full transition-colors"
                >
                  <ChevronRight className="w-6 h-6 rotate-180" />
                </button>
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-widest opacity-40 leading-none mb-1">Padh Rahe Hain:</h3>
                  <h2 className="text-xl font-bold italic tracking-tight">{selectedBook.volumeInfo.title}</h2>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-6">
                {!isOnline && (
                  <div className="hidden lg:flex items-center gap-2 px-4 py-1.5 bg-orange-100 text-orange-700 rounded-lg text-[9px] font-black uppercase tracking-widest border border-orange-200">
                    <HardDrive className="w-3 h-3" /> Offline Mode
                  </div>
                )}
                {/* Font Size Controls */}
                <div className="hidden sm:flex items-center bg-black/5 rounded-full p-1 border border-black/5">
                  <button onClick={() => setFontSize(Math.max(14, fontSize - 2))} className="p-2 hover:bg-black/10 rounded-full"><Minus className="w-4 h-4" /></button>
                  <div className="px-3 flex items-center gap-2">
                    <Type className="w-4 h-4" />
                    <span className="text-xs font-bold w-4 text-center">{fontSize}</span>
                  </div>
                  <button onClick={() => setFontSize(Math.min(48, fontSize + 2))} className="p-2 hover:bg-black/10 rounded-full"><Plus className="w-4 h-4" /></button>
                </div>

                {/* Alignment Controls */}
                <div className="hidden lg:flex items-center bg-black/5 rounded-full p-1 border border-black/5">
                  <button onClick={() => setTextAlign('left')} className={`p-2 rounded-full transition-colors ${textAlign === 'left' ? 'bg-[#5A5A40] text-white' : 'hover:bg-black/10'}`}><AlignLeft className="w-4 h-4" /></button>
                  <button onClick={() => setTextAlign('center')} className={`p-2 rounded-full transition-colors ${textAlign === 'center' ? 'bg-[#5A5A40] text-white' : 'hover:bg-black/10'}`}><AlignCenter className="w-4 h-4" /></button>
                  <button onClick={() => setTextAlign('right')} className={`p-2 rounded-full transition-colors ${textAlign === 'right' ? 'bg-[#5A5A40] text-white' : 'hover:bg-black/10'}`}><AlignRight className="w-4 h-4" /></button>
                  <button onClick={() => setTextAlign('justify')} className={`p-2 rounded-full transition-colors ${textAlign === 'justify' ? 'bg-[#5A5A40] text-white' : 'hover:bg-black/10'}`}><AlignJustify className="w-4 h-4" /></button>
                </div>

                <button 
                  onClick={() => setHyphenation(!hyphenation)}
                  className={`p-2 rounded-full hidden lg:flex items-center gap-2 border border-black/5 ${hyphenation ? 'bg-[#5A5A40] text-white' : 'bg-black/5 hover:bg-black/10'}`}
                >
                  <Scissors className="w-4 h-4" />
                  <span className="text-[10px] font-bold uppercase tracking-widest px-1">Hyphens</span>
                </button>

                {/* Line Height Control */}
                <button 
                  onClick={() => setLineHeight(lineHeight > 1.8 ? 1.2 : lineHeight + 0.2)}
                  className="p-2 bg-black/5 hover:bg-black/10 rounded-full hidden sm:block"
                >
                  <AlignLeft className="w-5 h-5" />
                </button>

                {/* Auto-Scroll Controls */}
                <div className="flex items-center bg-black/5 rounded-full p-1 border border-black/5">
                  <button 
                    onClick={() => setIsAutoScrolling(!isAutoScrolling)}
                    className={`p-2 rounded-full transition-all ${isAutoScrolling ? 'bg-[#5A5A40] text-white' : 'hover:bg-black/10'}`}
                  >
                    {isAutoScrolling ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                  <div className="flex items-center px-2 gap-1">
                    <FastForward className="w-3.5 h-3.5 opacity-40" />
                    <select 
                      value={scrollSpeed}
                      onChange={(e) => setScrollSpeed(Number(e.target.value))}
                      className="bg-transparent text-[10px] font-black uppercase outline-none cursor-pointer"
                    >
                      {[1, 2, 3, 5, 8, 10].map(s => (
                        <option key={s} value={s} className="text-black">v.{s}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Theme Selector */}
                <div className="flex items-center bg-black/5 rounded-full p-1 gap-1 border border-black/5">
                  {['cream', 'sepia', 'dark', 'midnight'].map(t => (
                    <button 
                      key={t}
                      onClick={() => setReaderTheme(t)}
                      className={`w-8 h-8 rounded-full border-2 border-white/50 shadow-sm transition-transform hover:scale-110 ${readerTheme === t ? 'scale-110 border-[#5A5A40]' : ''}`}
                      style={{ 
                        backgroundColor: t === 'cream' ? '#f5f5f0' : t === 'sepia' ? '#f4ecd8' : t === 'dark' ? '#1a1a1a' : '#000000' 
                      }}
                    />
                  ))}
                </div>

                <div className="w-[1px] h-6 bg-black/10 hidden sm:block"></div>

                <button 
                  onClick={() => setIsFullScreen(!isFullScreen)}
                  className="p-3 bg-black/5 hover:bg-black/10 rounded-full hidden sm:block"
                >
                  {isFullScreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
                </button>

                <button 
                  onClick={() => setIsReaderMode(false)}
                  className="p-3 bg-[#5A5A40] text-white rounded-full shadow-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </nav>

            {/* Reader Content Area */}
            <div 
              ref={readerRef}
              className="flex-1 overflow-y-auto px-6 py-20 scroll-smooth"
            >
              <div 
                className="max-w-3xl mx-auto reader-content"
                style={{ 
                  fontSize: `${fontSize}px`, 
                  lineHeight: lineHeight,
                  textAlign: textAlign,
                  // @ts-ignore
                  hyphens: hyphenation ? 'auto' : 'none',
                  // @ts-ignore
                  WebkitHyphens: hyphenation ? 'auto' : 'none'
                }}
              >
                <div className="text-center mb-20 space-y-6">
                  <h1 className="text-5xl md:text-7xl font-bold serif border-b-2 border-current pb-10 mb-10 tracking-tighter uppercase leading-none">
                    {selectedBook.volumeInfo.title}
                  </h1>
                  <p className="text-2xl italic opacity-60">Published by {selectedBook.volumeInfo.publisher || "Public Domain"}</p>
                </div>

                <div className="space-y-12 opacity-90 font-serif">
                   {/* Using snippets if available, otherwise description as placeholder since full text is behind external link */}
                   <p className="first-letter:text-8xl first-letter:font-bold first-letter:float-left first-letter:mr-3 first-letter:leading-none">
                     {selectedBook.volumeInfo.description?.replace(/<[^>]*>?/gm, '') || "Pustak ka sankshep yahan uplabdh nahi hai."}
                   </p>
                   
                   <p>
                     Digital yug mein gyan ka prasaar ab har kisi ke liye Refined hai. 
                     "The RefineBooks" aapko wahan le jata hai jahan itihas, vigyan aur sahitya milte hain. 
                     Iss pustak ke panno mein chupa hai ek anokha sansaar.
                   </p>
                   
                   <div className="py-20 flex flex-col items-center justify-center gap-6 border-t border-current/10 mt-20">
                      <p className="text-center italic opacity-40 max-w-md">
                        {isOnline ? "Ye ek preview mode hai. Poori kitaab padhne ke liye neeche diye gaye button ka upyog karein." : "Aap offline hain. Poori pustak padhne ke liye internet connection ki avashyakta hogi."}
                      </p>
                      {isOnline && selectedBook.accessInfo.webReaderLink && (
                        <a 
                          href={selectedBook.accessInfo.webReaderLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="bg-[#5A5A40] text-white px-10 py-5 rounded-2xl font-black uppercase tracking-[0.3em] text-xs shadow-2xl hover:scale-105 transition-all active:scale-95"
                        >
                           Poori Pustak Kholein <ExternalLink className="w-4 h-4 inline ml-2" />
                        </a>
                      )}
                   </div>
                </div>

                <div className="h-40"></div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="h-1 w-full bg-black/5">
              <div 
                className="h-full bg-[#5A5A40] transition-all duration-200" 
                style={{ width: `${readingProgress}%` }}
              ></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer */}
      <footer className="bg-[#f5f5f0] border-t border-[#1a1a1a]/10 py-32 px-6 relative overflow-hidden">
        {/* Background Text */}
        <div className="absolute top-0 right-0 text-[15vw] font-serif font-black opacity-[0.02] translate-x-1/4 leading-none select-none">
           LIBRARY
        </div>

        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-20 relative z-10">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-[#5A5A40] rounded-lg">
                <BookIcon className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight serif uppercase">The RefineBooks</h2>
            </div>
            <p className="text-[#1a1a1a]/40 max-w-sm mb-12 font-sans font-medium leading-relaxed">
              Duniya ki sabse badi digital library se judiye. Legal aur free books padhne ka 
              sabse aasaan tarika. Munshi Premchand se lekar Shakespeare tak, sab yahan hai.
            </p>
            <div className="flex gap-4">
              {['Twitter', 'Instagram', 'Github'].map(platform => (
                <div key={platform} className="w-12 h-12 rounded-2xl border border-[#1a1a1a]/10 flex items-center justify-center hover:bg-[#5A5A40] hover:text-white cursor-pointer transition-all active:scale-90 group">
                  <ExternalLink className="w-5 h-5 opacity-40 group-hover:opacity-100" />
                </div>
              ))}
            </div>
          </div>
          
          <div>
            <h4 className="text-[10px] font-black uppercase tracking-[0.3em] mb-10 text-[#1a1a1a]/30 italic">Sangrah (Collections)</h4>
            <ul className="space-y-6 text-sm font-bold tracking-widest text-[#1a1a1a]/60 uppercase">
              <li><button onClick={() => searchBooks("subject:philosophy")} className="hover:text-[#5A5A40] transition-colors">Darshan (Philosophy)</button></li>
              <li><button onClick={() => searchBooks("subject:psychology")} className="hover:text-[#5A5A40] transition-colors">Manovigyan (Psychology)</button></li>
              <li><button onClick={() => searchBooks("subject:history")} className="hover:text-[#5A5A40] transition-colors">Itihas (History)</button></li>
              <li><button onClick={() => searchBooks("subject:horror")} className="hover:text-[#5A5A40] transition-colors">Daravani (Horror)</button></li>
            </ul>
          </div>

          <div>
            <h4 className="text-[10px] font-black uppercase tracking-[0.3em] mb-10 text-[#1a1a1a]/30 italic">Sahyog (Help)</h4>
            <ul className="space-y-6 text-sm font-bold tracking-widest text-[#1a1a1a]/60 uppercase">
              <li><a href="#" className="hover:text-[#5A5A40] transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-[#5A5A40] transition-colors">Copyright Info</a></li>
              <li><a href="#" className="hover:text-[#5A5A40] transition-colors">Legal Terms</a></li>
              <li><a href="#" className="hover:text-[#5A5A40] transition-colors">Contact Us</a></li>
            </ul>
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto border-t border-[#1a1a1a]/5 mt-32 pt-12 flex flex-col md:flex-row justify-between items-center gap-8">
          <p className="text-[9px] uppercase tracking-[0.4em] font-black text-[#1a1a1a]/20">Designed with Respect for Knowledge © 2026</p>
          <div className="flex gap-12 text-[9px] uppercase tracking-[0.4em] font-black text-[#1a1a1a]/20">
             <span>Digital India Initiative</span>
             <span>Open Access Certified</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
