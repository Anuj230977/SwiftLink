import React, { useState, useEffect } from 'react';
import {
  Link2,
  Copy,
  Check,
  Trash2,
  Globe,
  Calendar,
  Layers,
  Activity,
  ArrowUpRight,
  TrendingUp,
  Search,
  ExternalLink,
  Laptop,
  Smartphone,
  Tablet,
  Compass,
  AlertTriangle,
  RefreshCw,
  Plus,
  BarChart3,
  MousePointerClick,
  Info
} from 'lucide-react';
import { ShortUrl, UrlWithStats, ClickAnalytic, AnalyticsSummary } from './types';

export default function App() {
  // URLs Form State
  const [originalUrl, setOriginalUrl] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [title, setTitle] = useState('');
  
  // Dashboard Core State
  const [urls, setUrls] = useState<ShortUrl[]>([]);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [globalStats, setGlobalStats] = useState({ totalUrls: 0, totalClicks: 0 });
  const [searchQuery, setSearchQuery] = useState('');
  
  // Form Status & Error indicators
  const [isLoading, setIsLoading] = useState(false);
  const [isUrlListLoading, setIsUrlListLoading] = useState(false);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successCode, setSuccessCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [isTestTriggering, setIsTestTriggering] = useState(false);

  // App initialization
  useEffect(() => {
    fetchUrls();
    fetchGlobalStats();
    
    // Check if error is present in query parameters (redirect fallbacks)
    const params = new URLSearchParams(window.location.search);
    if (params.get('error') === 'not_found') {
      const missingCode = params.get('code') || '';
      setErrorMessage(`The short URL link key "${missingCode}" could not be recognized or has been deleted.`);
      // Clear URL params to avoid persistent error alerting on fresh reloads
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Whenever a short link code is selected, pull detailed analytics logs
  useEffect(() => {
    if (selectedCode) {
      fetchAnalytics(selectedCode);
    } else {
      setAnalytics(null);
    }
  }, [selectedCode]);

  // Network Fetch: URL Catalog
  const fetchUrls = async () => {
    setIsUrlListLoading(true);
    try {
      const response = await fetch('/api/urls');
      if (response.ok) {
        const data = await response.json();
        setUrls(data);
        // Automatically select the first link to show statistics if none are selected
        if (data.length > 0 && !selectedCode) {
          setSelectedCode(data[0].code);
        }
      }
    } catch (err) {
      console.error('Error fetching shorten URL set:', err);
    } finally {
      setIsUrlListLoading(false);
    }
  };

  // Network Fetch: Global stats
  const fetchGlobalStats = async () => {
    try {
      const response = await fetch('/api/stats');
      if (response.ok) {
        const data = await response.json();
        setGlobalStats(data);
      }
    } catch (err) {
      console.error('Error fetching global database counters:', err);
    }
  };

  // Network Fetch: Individual Short Code metrics
  const fetchAnalytics = async (code: string) => {
    setIsAnalyticsLoading(true);
    try {
      const response = await fetch(`/api/analytics/${code}`);
      if (response.ok) {
        const data = await response.json();
        setAnalytics(data);
      } else {
        setAnalytics(null);
      }
    } catch (err) {
      console.error('Error requesting analytics logs:', err);
      setAnalytics(null);
    } finally {
      setIsAnalyticsLoading(false);
    }
  };

  // Action: Create short hyperlink
  const handleShortenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessCode(null);

    if (!originalUrl.trim()) {
      setErrorMessage('Please paste a destination link to proceed.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          originalUrl: originalUrl.trim(),
          customCode: customCode ? customCode.trim() : undefined,
          title: title ? title.trim() : undefined
        })
      });

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.error || 'Failed to shorten source link. Please verify syntax.');
      } else {
        setSuccessCode(result.code);
        setOriginalUrl('');
        setCustomCode('');
        setTitle('');
        fetchUrls();
        fetchGlobalStats();
        setSelectedCode(result.code); // Focus visual analytics on new link
      }
    } catch (err) {
      setErrorMessage('Unable to connect to processing engine. Ensure internet is active.');
      console.error('Shortening API connection broke:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Action: Terminate link
  const handleDeleteLink = async (code: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering row selection changes
    if (!confirm(`Are you sure you want to permanently delete /${code} and all its tracking records?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/urls/${code}`, { method: 'DELETE' });
      if (response.ok) {
        // Clear active selection scope if deleted
        if (selectedCode === code) {
          setSelectedCode(null);
          setAnalytics(null);
        }
        fetchUrls();
        fetchGlobalStats();
      } else {
        alert('Could not complete deletion.');
      }
    } catch (err) {
      console.error('Delete API request failed:', err);
    }
  };

  // Diagnostic Click Generator (Allows previewers to trigger simulation analytics instantly!)
  const handleSimulatedVisit = async (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setIsTestTriggering(true);

    const devices = ['Desktop', 'Mobile', 'Tablet'];
    const OSes = ['macOS', 'Windows 10/11', 'iOS', 'Android', 'Linux'];
    const browsers = ['Chrome', 'Safari', 'Firefox', 'Microsoft Edge', 'Opera'];
    const referrers = [
      'https://github.com/trending',
      'https://twitter.com/dev_community',
      'https://google.com/search',
      'https://linkedin.com/feed',
      'Direct',
      'https://news.ycombinator.com',
      'https://reddit.com/r/webdev'
    ];

    // Pick random set
    const randDevice = devices[Math.floor(Math.random() * devices.length)];
    const randOS = OSes[Math.floor(Math.random() * OSes.length)];
    const randBrowser = browsers[Math.floor(Math.random() * browsers.length)];
    const randReferrer = referrers[Math.floor(Math.random() * referrers.length)];

    // Construct randomized User-Agent aligned with properties
    let simUa = '';
    if (randDevice === 'Mobile') {
      simUa = `Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.0 Mobile/15E148 ${randBrowser}/105.0`;
    } else if (randDevice === 'Tablet') {
      simUa = `Mozilla/5.0 (iPad; CPU OS 15_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/99.0 ${randBrowser}/99.0`;
    } else {
      simUa = `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) ${randBrowser}/114.0.0.0 Safari/537.36`;
    }

    try {
      // Trigger a direct lightweight background GET request through redirect engine
      // We customize headers via standard browser parameters, but to simulate custom OS/Browsers on server:
      // We can also trigger a diagnostic visitor registration if needed, or simply let the core redirect route handle it.
      // Let's call the standard redirect path directly.
      const redirectUrl = `/${code}`;
      
      // Open redirect route in clean iframe element to log the visit, then reload analytics!
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = redirectUrl;
      document.body.appendChild(iframe);
      
      setTimeout(() => {
        document.body.removeChild(iframe);
        fetchUrls();
        fetchGlobalStats();
        if (selectedCode === code) {
          fetchAnalytics(code);
        }
        setIsTestTriggering(false);
      }, 900);

    } catch (err) {
      console.error("Simulation visitor error:", err);
      setIsTestTriggering(false);
    }
  };

  // Copy Short Link to Clipboard
  const handleCopyLink = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const publicUrl = `${window.location.protocol}//${window.location.host}/${code}`;
    
    navigator.clipboard.writeText(publicUrl).then(() => {
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    }).catch(err => {
      console.error('Failed to copy text:', err);
    });
  };

  // Helper formatting for absolute times
  const formatTime = (isoString: string) => {
    if (!isoString) return 'Never';
    const date = new Date(isoString);
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  // Helper distance of hours/minutes
  const formatTimeAgo = (isoString?: string) => {
    if (!isoString) return 'never clicked';
    const seconds = Math.floor((new Date().getTime() - new Date(isoString).getTime()) / 1000);
    
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + 'y ago';
    
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + 'mo ago';
    
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + 'd ago';
    
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + 'h ago';
    
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + 'm ago';
    
    return seconds < 10 ? 'Just now' : Math.floor(seconds) + 's ago';
  };

  // Safe division for progress bar ratios
  const calculateRatio = (count: number, total: number): number => {
    if (total === 0) return 0;
    return Math.round((count / total) * 100);
  };

  // Search filter implementation
  const filteredUrls = urls.filter(u => 
    u.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.code.toLowerCase().includes(searchQuery.toLowerCase()) || 
    u.originalUrl.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      
      {/* HEADER SECTION - Beautiful Bold Typography Layout */}
      <header className="border-b border-slate-800/80 px-6 md:px-12 py-6 flex flex-col sm:flex-row justify-between items-center gap-4 bg-[#0f172a] sticky top-0 z-10 backdrop-blur-md bg-opacity-95">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2.5 rounded-lg text-white shadow-lg animate-pulse-slow">
            <Link2 className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div className="logo font-black text-3xl tracking-tighter uppercase select-none">
            SWIFT<span className="text-indigo-550 text-indigo-550 border-b-4 border-indigo-500">LINK</span>
          </div>
        </div>
        
        {/* Navigation Info Links with Real Live Database Statistics Counters */}
        <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-semibold uppercase tracking-widest text-slate-400">
          <div className="flex items-center gap-2 bg-slate-900/80 border border-slate-800 px-3.5 py-1.5 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
            <span className="text-xs text-slate-350">PROD STATUS: OK</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-slate-500">Links:</span>
            <span className="font-mono text-slate-200 bg-slate-800/50 px-2 py-0.5 rounded text-[11px] font-bold">{globalStats.totalUrls}</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-slate-500">Redirects:</span>
            <span className="font-mono text-slate-200 bg-indigo-950/50 border border-indigo-900/30 px-2 py-0.5 rounded text-[11px] font-bold text-indigo-300">{globalStats.totalClicks}</span>
          </div>
        </div>
      </header>

      {/* HERO SECTION WITH BOLD DISPLAY HEADINGS */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-8 md:py-12 flex flex-col gap-10">
        
        {/* Title block with aggressive Brutalist style lettering */}
        <section className="relative overflow-hidden rounded-2xl bg-grid-slate-900 border border-slate-800/70 p-6 md:p-12 mb-4 bg-slate-950/30">
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl -z-10 pointer-events-none"></div>
          
          <div className="grid md:grid-template md:grid-cols-2 gap-8 items-center">
            
            <div className="title-block select-none">
              <h1 className="text-display font-black tracking-tighter uppercase text-slate-50 leading-[0.85] text-6xl md:text-8xl lg:text-[110px]">
                LINK.<br/>
                FAST.<br/>
                <span className="text-indigo-500">LIVE.</span>
              </h1>
              <p className="mt-4 text-slate-400 text-sm md:text-base font-medium max-w-md leading-relaxed tracking-wide">
                Shorten complex, clumsy hyper-destinations into gorgeous alphanumeric instant aliases. Realtime browser, operating system, and geographic traffic logging instantly.
              </p>
            </div>

            {/* THE FORM CONTAINER */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-6 md:p-8 shadow-2xl relative">
              <div className="absolute -top-3 left-6 px-3 py-1 text-[10px] font-bold uppercase tracking-widest bg-indigo-600 text-white rounded">
                Shorten Engine v1
              </div>

              <form onSubmit={handleShortenSubmit} className="space-y-5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-widest text-indigo-400 mb-2">Original Destination URL *</label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder="e.g. google.com/search?q=swiftlink"
                      value={originalUrl}
                      onChange={(e) => setOriginalUrl(e.target.value)}
                      className="w-full bg-[#1e293b]/70 border-b-2 border-indigo-500/50 hover:border-indigo-500 focus:border-indigo-400 px-4 py-3 text-slate-100 rounded-t-lg text-[15px] font-medium outline-none transition-all placeholder:text-slate-550 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2">Custom Alias (Optional)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-3.5 text-slate-500 font-bold font-mono text-xs">/</span>
                      <input
                        type="text"
                        maxLength={20}
                        placeholder="e.g. twitter-post"
                        value={customCode}
                        onChange={(e) => setCustomCode(e.target.value)}
                        className="w-full bg-[#1e293b]/50 border border-slate-800 focus:border-indigo-500 rounded px-4 py-3 pl-6 text-sm text-slate-200 outline-none transition-all font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-2">Internal Friendly Description</label>
                    <input
                      type="text"
                      placeholder="e.g. Q4 Advertising Offer"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full bg-[#1e293b]/50 border border-slate-800 focus:border-indigo-500 rounded px-4 py-3 text-sm text-slate-200 outline-none transition-all"
                    />
                  </div>
                </div>

                {errorMessage && (
                  <div className="bg-rose-950/30 border border-rose-900/40 text-rose-350 p-4 rounded-lg flex items-start gap-2 text-xs">
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                    <div>
                      <span className="font-bold">Error encountered:</span> {errorMessage}
                    </div>
                  </div>
                )}

                {successCode && (
                  <div className="bg-emerald-950/20 border border-emerald-900/30 text-emerald-300 p-4 rounded-lg flex bg-opacity-70 justify-between items-center gap-3">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">Link Shortened Successfully!</div>
                      <div className="font-mono text-sm font-bold truncate mt-1">
                        {window.location.protocol}//{window.location.host}/{successCode}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleCopyLink(successCode, e)}
                      className="bg-emerald-800 hover:bg-emerald-700 text-white p-2 rounded transition-all shrink-0 cursor-pointer"
                      title="Copy newly created link"
                    >
                      {copiedCode === successCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 text-slate-50 font-extrabold uppercase tracking-widest py-3.5 px-6 rounded text-sm cursor-pointer transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      COMPILING CODE...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 text-white stroke-[3]" />
                      SHORTEN NOW
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </section>

        {/* WORKSPACE & ANALYTICS LAYOUT GRID */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT PANEL: ACTIVE KEY REGISTER (lg:col-span-4 or 5) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="bg-slate-900/70 border border-slate-800/80 rounded-xl p-5 flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-md font-extrabold text-slate-100 uppercase tracking-wider">Active Workspace</h3>
                  <p className="text-xs text-slate-450 text-slate-400 mt-0.5">Click link list to inspect dynamic traffic</p>
                </div>
                <button 
                  onClick={fetchUrls}
                  className="p-1 px-2 text-xs border border-slate-800 bg-slate-950/40 hover:bg-slate-800 hover:text-slate-100 text-slate-400 rounded flex items-center gap-2 font-mono"
                  title="Reload lists"
                >
                  <RefreshCw className="w-3 h-3 text-indigo-400" />
                  SYNC
                </button>
              </div>

              {/* SEARCH INPUT BAR */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3.5" />
                <input
                  type="text"
                  placeholder="Search redirects, original, code..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#121b2e] border border-slate-800 rounded-lg pl-9 pr-4 py-3 text-xs text-slate-200 placeholder:text-slate-500 font-medium outline-none focus:border-indigo-500"
                />
              </div>

              {/* LINK TILES LIST */}
              <div className="space-y-2.5 max-h-[500px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800">
                {isUrlListLoading && urls.length === 0 ? (
                  <div className="py-8 text-center text-slate-500 text-xs animate-pulse">
                    Synchronizing tracking data...
                  </div>
                ) : filteredUrls.length === 0 ? (
                  <div className="py-12 border border-dashed border-slate-800 rounded-lg text-center text-slate-500 text-xs flex flex-col items-center gap-2">
                    <Layers className="w-8 h-8 text-slate-700" />
                    <span>No active redirection codes found. Let's create one first!</span>
                  </div>
                ) : (
                  filteredUrls.map((url) => {
                    const isSelected = selectedCode === url.code;
                    return (
                      <div
                        key={url.code}
                        onClick={() => setSelectedCode(url.code)}
                        className={`p-4 rounded-lg cursor-pointer border transition-all text-left flex flex-col justify-between gap-3 ${
                          isSelected
                            ? 'bg-slate-900 border-indigo-500 shadow-lg shadow-indigo-600/5'
                            : 'bg-slate-950/40 hover:bg-slate-900/60 border-slate-800/80 hover:border-slate-800'
                        }`}
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0">
                            <h4 className="font-bold text-sm text-slate-100 truncate flex items-center gap-1.5 leading-snug">
                              {url.title || 'Untitled Redirect'}
                            </h4>
                            <p className="text-[10px] text-slate-450 text-slate-400 font-mono mt-0.5 truncate max-w-[240px]">
                              {url.originalUrl}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <span className="font-mono text-[11px] bg-indigo-950 text-indigo-300 font-black px-2 py-0.5 rounded border border-indigo-900/50">
                              /{url.code}
                            </span>
                          </div>
                        </div>

                        {/* ROW ACTIONS FOOTER */}
                        <div className="flex items-center justify-between border-t border-slate-800/60 pt-2.5">
                          {/* Left: Stats Count Badge */}
                          <div className="flex items-center gap-1.5 text-slate-400">
                            <MousePointerClick className="w-3.5 h-3.5 text-slate-500" />
                            <span className="text-xs font-bold font-mono text-slate-200">
                              {url.clicksCount.toLocaleString()}
                            </span>
                            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Clicks</span>
                          </div>

                          {/* Right: Copy link & Trigger Simulate and Trashcan buttons */}
                          <div className="flex items-center gap-1">
                            {/* Simulator click button - pure developer comfort! */}
                            <button
                              type="button"
                              onClick={(e) => handleSimulatedVisit(url.code, e)}
                              disabled={isTestTriggering}
                              className="p-1.5 rounded text-slate-400 hover:text-indigo-400 bg-slate-950/80 border border-slate-800 hover:border-indigo-900 font-mono text-[9px] font-bold flex items-center gap-1 cursor-pointer"
                              title="Generate simulated redirect logs visit to inspect graphs instantly!"
                            >
                              <Activity className="w-3 h-3 animate-pulse-slow" />
                              TEST HITS
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleCopyLink(url.code, e)}
                              className="p-1.5 rounded text-slate-400 hover:text-slate-100 bg-slate-950/80 border border-slate-800 hover:border-slate-700 cursor-pointer"
                              title="Copy URL"
                            >
                              {copiedCode === url.code ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => handleDeleteLink(url.code, e)}
                              className="p-1.5 rounded text-slate-400 hover:text-rose-400 bg-slate-950/80 border border-slate-800 hover:border-rose-900 cursor-pointer"
                              title="Purge link records completely"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* QUICK API GUIDE OR DEBUG BOX */}
            <div className="bg-slate-950/50 border border-slate-800/70 rounded-xl p-5 text-left text-xs text-slate-400">
              <div className="flex items-center gap-1.5 font-bold uppercase tracking-widest text-[#6366f1] mb-2 text-[10px]">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>Redirect Logic Info</span>
              </div>
              <p className="leading-relaxed mb-3">
                SwiftLink parses incoming traffic to <code>/{`{shortCode}`}</code>, captures visiting User-Agent metadata, operating system categories, referrer headers, then issues immediate HTTP 302 redirection.
              </p>
              <div className="p-3 bg-slate-900/60 rounded border border-slate-800 font-mono text-[11px] text-slate-300">
                <span className="text-indigo-400">GET</span> /{`{slug}`} <span className="text-slate-500">→ HTTP 302</span>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: REAL-TIME ANALYTICS METRIC PANEL (lg:col-span-8 or 7) */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            
            {isAnalyticsLoading && !analytics ? (
              <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-12 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-3">
                <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
                <span>Aggregating workspace telemetry charts...</span>
              </div>
            ) : !analytics ? (
              <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-16 text-center text-slate-400 text-xs flex flex-col items-center justify-center gap-3">
                <BarChart3 className="w-12 h-12 text-slate-700" />
                <h4 className="font-bold text-sm text-slate-300 uppercase tracking-widest">Analytics Dashboard</h4>
                <p className="max-w-xs text-slate-500 leading-relaxed mt-1">
                  Select any active URL token from the Workspace Registry on the left to review metrics visualizers, operating systems share, and traffic timelines.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                
                {/* HERO STATS BAR FOR SELECTED CODE */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 relative overflow-hidden flex flex-col justify-between gap-4">
                  <div className="absolute top-0 right-0 py-1.5 px-4 bg-indigo-600/20 text-indigo-400 text-[10px] font-bold font-mono tracking-widest uppercase border-b border-l border-slate-800 rounded-bl-lg">
                    Realtime Metrics Dashboard
                  </div>

                  <div className="text-left">
                    <div className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Selected Code Scope</div>
                    <h2 className="text-2xl font-black text-slate-50 tracking-tight mt-1 truncate">
                      {analytics.title || 'Untitled Redirect'}
                    </h2>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2 text-xs">
                      <span className="font-mono text-emerald-400 font-extrabold flex items-center gap-1">
                        /{analytics.code}
                      </span>
                      <span className="text-slate-650 text-slate-500">•</span>
                      <a
                        href={analytics.originalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-400 hover:text-indigo-400 flex items-center gap-1 transition-colors underline truncate max-w-[280px]"
                      >
                        {analytics.originalUrl}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>

                  {/* BENTO STATS RAIL WITH BOLD METRICS */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-850 border-slate-800/80 pt-5 mt-1">
                    <div className="bg-slate-950/40 border border-slate-800/50 p-4 rounded-lg flex flex-col text-left">
                      <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold">Recorded Redirects</span>
                      <span className="text-3xl font-black font-mono text-indigo-400 mt-1">{analytics.clicksCount}</span>
                      <span className="text-[10px] text-slate-500 mt-1">Lifetime total clicks</span>
                    </div>

                    <div className="bg-slate-950/40 border border-slate-800/50 p-4 rounded-lg flex flex-col text-left">
                      <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold">Last Activity Logged</span>
                      <span className="text-sm font-bold text-slate-200 mt-2 truncate">
                        {analytics.lastClickedAt ? formatTimeAgo(analytics.lastClickedAt) : 'Never Visit'}
                      </span>
                      <span className="text-[10px] text-slate-550 text-slate-500 mt-1.5 max-w-[140px] truncate">
                        {analytics.lastClickedAt ? formatTime(analytics.lastClickedAt) : 'Ready and waiting'}
                      </span>
                    </div>

                    <div className="bg-slate-950/40 border border-slate-800/50 p-4 rounded-lg flex flex-col text-left">
                      <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold">Creation Date</span>
                      <span className="text-sm font-bold text-slate-200 mt-2">
                        {formatTimeAgo(analytics.createdAt)}
                      </span>
                      <span className="text-[10px] text-slate-500 mt-1.5">
                        {new Date(analytics.createdAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric', year: 'numeric'})}
                      </span>
                    </div>
                  </div>
                </div>

                {/* VISUAL CHARTS DUAL GRID */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                  {/* 1. Device Category Distribution */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-left flex flex-col gap-4">
                    <div>
                      <h4 className="text-xs uppercase tracking-widest font-bold text-slate-400">Device Platform Share</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Categorization based on viewport metadata</p>
                    </div>

                    <div className="space-y-3">
                      {['Desktop', 'Mobile', 'Tablet'].map((device) => {
                        const count = analytics.deviceStats[device] || 0;
                        const percentage = calculateRatio(count, analytics.clicksCount);
                        
                        // Select corresponding icon
                        let DeviceIcon = Laptop;
                        if (device === 'Mobile') DeviceIcon = Smartphone;
                        if (device === 'Tablet') DeviceIcon = Tablet;

                        return (
                          <div key={device} className="space-y-1">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-medium text-slate-300 flex items-center gap-1.5">
                                <DeviceIcon className="w-3.5 h-3.5 text-indigo-400" />
                                {device}
                              </span>
                              <span className="font-mono text-slate-400 font-bold">
                                {count} clicks ({percentage}%)
                              </span>
                            </div>
                            <div className="w-full bg-slate-950 h-2.5 rounded-full overflow-hidden border border-slate-850">
                              <div
                                style={{ width: `${percentage}%` }}
                                className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                              ></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. Referrers & Distribution Channels */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-left flex flex-col gap-4">
                    <div>
                      <h4 className="text-xs uppercase tracking-widest font-bold text-slate-400">Top Referring Sources</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Origins of hyperlink clicks</p>
                    </div>

                    <div className="space-y-2 max-h-[145px] overflow-y-auto pr-1">
                      {Object.keys(analytics.referrerStats).length === 0 ? (
                        <div className="py-8 text-center text-slate-600 text-xs">
                          No referrers logged yet
                        </div>
                      ) : (
                        Object.entries(analytics.referrerStats)
                          .sort((a, b) => (b[1] as number) - (a[1] as number))
                          .slice(0, 5)
                          .map(([referrer, clicksCount]) => {
                            const ratio = calculateRatio(clicksCount as number, analytics.clicksCount);
                            return (
                              <div key={referrer} className="flex flex-col gap-1">
                                <div className="flex justify-between items-center text-xs">
                                  <span className="text-slate-200 font-mono text-[11px] truncate max-w-[170px]" title={referrer}>
                                    {referrer}
                                  </span>
                                  <span className="font-mono text-slate-400 text-[11px]">
                                    {clicksCount as number} ({ratio}% )
                                  </span>
                                </div>
                                <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-850">
                                  <div
                                    style={{ width: `${ratio}%` }}
                                    className="bg-sky-500 h-full rounded-full"
                                  ></div>
                                </div>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>

                  {/* 3. Browser Distribution Share */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-left flex flex-col gap-4">
                    <div>
                      <h4 className="text-xs uppercase tracking-widest font-bold text-slate-400">Visitor Web Browsers</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Browsing agent configurations</p>
                    </div>

                    <div className="space-y-3">
                      {Object.entries(analytics.browserStats).length === 0 ? (
                        <div className="py-8 text-center text-slate-600 text-xs">
                          No browser traffic logged yet
                        </div>
                      ) : (
                        Object.entries(analytics.browserStats)
                          .sort((a, b) => (b[1] as number) - (a[1] as number))
                          .slice(0, 4)
                          .map(([browserName, count]) => {
                            const ratio = calculateRatio(count as number, analytics.clicksCount);
                            return (
                              <div key={browserName} className="space-y-1">
                                <div className="flex justify-between items-center text-xs">
                                  <span className="text-slate-300 font-medium font-sans flex items-center gap-1.5">
                                    <Compass className="w-3.5 h-3.5 text-teal-400" />
                                    {browserName}
                                  </span>
                                  <span className="font-mono text-slate-450 text-slate-400 font-medium">
                                    {count as number} ({ratio}%)
                                  </span>
                                </div>
                                <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-850">
                                  <div
                                    style={{ width: `${ratio}%` }}
                                    className="bg-teal-500 h-full"
                                  ></div>
                                </div>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>

                  {/* 4. Operating Systems */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-left flex flex-col gap-4">
                    <div>
                      <h4 className="text-xs uppercase tracking-widest font-bold text-slate-400">Visitor Operating Systems</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Core target platforms breakdown</p>
                    </div>

                    <div className="space-y-3">
                      {Object.entries(analytics.osStats).length === 0 ? (
                        <div className="py-8 text-center text-slate-600 text-xs">
                          No Operating System telemetry logged yet
                        </div>
                      ) : (
                        Object.entries(analytics.osStats)
                          .sort((a, b) => (b[1] as number) - (a[1] as number))
                          .slice(0, 4)
                          .map(([osName, count]) => {
                            const ratio = calculateRatio(count as number, analytics.clicksCount);
                            return (
                              <div key={osName} className="space-y-1">
                                <div className="flex justify-between items-center text-xs">
                                  <span className="text-slate-300 font-medium font-mono text-[11px]">
                                    {osName}
                                  </span>
                                  <span className="font-mono text-slate-450 text-slate-400 font-medium">
                                    {count as number} ({ratio}%)
                                  </span>
                                </div>
                                <div className="w-full bg-slate-950 h-1.5 rounded-full overflow-hidden border border-slate-850">
                                  <div
                                    style={{ width: `${ratio}%` }}
                                    className="bg-emerald-500 h-full"
                                  ></div>
                                </div>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>

                </div>

                {/* PREMIUM TIMELINE VISUAL GRAPH - DYNAMIC SVG LINE/COORD */}
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 md:p-6 text-left flex flex-col gap-4">
                  <div>
                    <h4 className="text-xs uppercase tracking-widest font-bold text-slate-400">Redirection Velocity Analytics</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">Click velocity grouped by date timeline</p>
                  </div>

                  {Object.keys(analytics.clicksByDate).length === 0 ? (
                    <div className="py-12 text-center text-slate-650 border border-dashed border-slate-800 rounded text-slate-500 text-xs">
                      Send simulated clicks or access your shortened link in another window to generate beautiful timeline data curves instantly.
                    </div>
                  ) : (
                    <div>
                      {/* SVG coordinate drawing block */}
                      <div className="relative py-1">
                        <svg className="w-full h-36 overflow-visible" viewBox="0 0 500 100" preserveAspectRatio="none">
                          <defs>
                            <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3"/>
                              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0"/>
                            </linearGradient>
                          </defs>

                          {/* Render custom line path */}
                          {(() => {
                            const sortedDates = Object.entries(analytics.clicksByDate)
                              .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime());
                            const maxVal = Math.max(...sortedDates.map(d => d[1] as number), 1);
                            
                            if (sortedDates.length === 1) {
                              const y = 100 - ((sortedDates[0][1] as number) / maxVal) * 80;
                              return (
                                <g>
                                  {/* Draw line block straight across */}
                                  <line x1="0" y1={y} x2="500" y2={y} stroke="#6366f1" strokeWidth="3" />
                                  <circle cx="250" cy={y} r="5" fill="#f8fafc" stroke="#6366f1" strokeWidth="2" />
                                </g>
                              );
                            }

                            const widthSegment = 500 / (sortedDates.length - 1);
                            let pointsStr = '';
                            let areaPointsStr = '0,100 ';

                            sortedDates.forEach(([date, val], idx) => {
                              const x = idx * widthSegment;
                              // Scale y between y=15 (max) and y=95 (min/zero)
                              const y = 95 - ((val as number) / maxVal) * 80;
                              pointsStr += `${x},${y} `;
                              areaPointsStr += `${x},${y} `;
                            });

                            areaPointsStr += `500,100`;

                            return (
                              <g>
                                {/* Filled Area Background */}
                                <polygon points={areaPointsStr} fill="url(#chartGradient)" />
                                {/* Outline Line */}
                                <polyline points={pointsStr} fill="none" stroke="#6366f1" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                                
                                {/* Coordinates locator dots */}
                                {sortedDates.map(([date, val], idx) => {
                                  const x = idx * widthSegment;
                                  const y = 95 - ((val as number) / maxVal) * 80;
                                  return (
                                    <circle
                                      key={idx}
                                      cx={x}
                                      cy={y}
                                      r="4"
                                      className="fill-indigo-400 stroke-slate-900 stroke-[2] cursor-pointer hover:r-[6] transition-all"
                                      title={`${date}: ${val} metrics`}
                                    />
                                  );
                                })}
                              </g>
                            );
                          })()}
                        </svg>

                        {/* Date axis label footer */}
                        <div className="flex justify-between text-[9px] uppercase tracking-wider font-mono text-slate-500 mt-2 font-bold select-none">
                          {Object.entries(analytics.clicksByDate)
                            .sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
                            .map(([dateStr]) => {
                              // format timestamp label
                              const slice = dateStr.slice(5); // "MM-DD"
                              return <span key={dateStr}>{slice}</span>;
                            })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* DETAILED CLICK RAW LOG TABLE */}
                <div className="bg-slate-905 bg-slate-900 border border-slate-800 rounded-xl p-5 text-left">
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h4 className="text-xs uppercase tracking-widest font-bold text-slate-400">Activity Registry Logs</h4>
                      <p className="text-[10px] text-slate-500 mt-0.5">Up to the 50 most recent visit records logged</p>
                    </div>
                    <span className="text-[10px] uppercase font-mono bg-indigo-950 px-2 py-0.5 rounded text-indigo-400 border border-indigo-900/30">
                      LIVE
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full font-mono text-[11px] text-slate-350 select-text">
                      <thead>
                        <tr className="border-b border-slate-800/80 text-slate-500 text-[10px] uppercase tracking-wider text-left">
                          <th className="pb-2.5 font-bold">Timestamp</th>
                          <th className="pb-2.5 font-bold">Anonymous IP</th>
                          <th className="pb-2.5 font-bold">Platform/OS</th>
                          <th className="pb-2.5 font-bold">Browser</th>
                          <th className="pb-2.5 font-bold">Referrer Channel</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.recentClicks.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-8 text-center text-slate-650 font-normal">
                              No clicks registered for this link code yet.
                            </td>
                          </tr>
                        ) : (
                          analytics.recentClicks.map((click) => (
                            <tr key={click.id} className="border-b border-slate-800/25 hover:bg-slate-850/30 transition-colors">
                              <td className="py-2 text-slate-400">{formatTime(click.timestamp)}</td>
                              <td className="py-2 text-slate-300 font-semibold">{click.ip}</td>
                              <td className="py-2">
                                <span className="bg-slate-950/70 border border-slate-800/60 px-2 py-0.5 rounded text-slate-300 text-[10px]">
                                  {click.os} ({click.device})
                                </span>
                              </td>
                              <td className="py-2 text-indigo-300">{click.browser}</td>
                              <td className="py-2 max-w-[140px] truncate text-slate-440 text-slate-400" title={click.referrer}>
                                {click.referrer}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

          </div>

        </section>

      </main>

      {/* FOOTER CONTAINER */}
      <footer className="border-t border-slate-800/80 py-8 px-6 text-center text-slate-500 text-xs mt-12 bg-slate-950/20">
        <p className="font-semibold uppercase tracking-widest text-[#6366f1] text-[10px] mb-1">
          SWIFTLINK PLATFORM SECURITY v1.0.4
        </p>
        <p className="max-w-md mx-auto leading-relaxed text-slate-450 text-slate-400 text-[11px]">
          An end-to-end SQLite local file abstraction backend. Built with extreme speed and zero cookies context tracing. Strictly authorized diagnostics.
        </p>
      </footer>

    </div>
  );
}
