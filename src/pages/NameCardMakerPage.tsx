import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useTheme } from '../context/ThemeContext';

const NAME_CARD_TOOL_SRC = '/assets/aistudio/shyamal-sylhet-namecard__1__e6b71e00.html';
const HOST_THEME_STYLE_ID = 'mxb-host-theme-sync';

const HOST_THEME_CSS = `
  html, body {
    max-width: 100%;
    overflow-x: clip;
  }

  body {
    background: #F7F8FA !important;
    color: #0F172A !important;
    transition: background-color 150ms ease, color 150ms ease;
  }

  header {
    background: #FFFFFF !important;
    border-bottom: 3px solid #4F46E5 !important;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  }

  header h1 {
    color: #0F172A !important;
  }

  section {
    background: #FFFFFF !important;
    border: 1px solid #E5E7EB !important;
    box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
  }

  label {
    color: #0F172A !important;
  }

  input, select, button {
    border-color: #E5E7EB !important;
    color: #0F172A !important;
    background: #FFFFFF !important;
  }

  input:focus-visible, select:focus-visible, button:focus-visible {
    outline: 2px solid rgba(79, 70, 229, 0.45) !important;
    outline-offset: 1px;
  }

  input[type=range] {
    border: 0 !important;
    background: transparent !important;
    accent-color: #4F46E5 !important;
  }

  button.go {
    background: #4F46E5 !important;
    color: #FFFFFF !important;
    border: 0 !important;
  }

  button.go:hover:not(:disabled) {
    background: #4338CA !important;
  }

  button.gr {
    background: #059669 !important;
    color: #FFFFFF !important;
    border: 0 !important;
  }

  button.gr:hover:not(:disabled) {
    background: #047857 !important;
  }

  #gal button {
    background: #1E293B !important;
    color: #F8FAFC !important;
    border-color: #334155 !important;
  }

  #gal button.on {
    outline: 4px solid #4F46E5 !important;
  }

  #msg {
    color: #334155 !important;
  }

  #warn {
    color: #B45309 !important;
  }

  html {
    color-scheme: light;
  }

  html[data-mxb-theme="dark"] {
    color-scheme: dark;
  }

  /* Dark mode synced with website theme */
  html[data-mxb-theme="dark"] body {
    background: #0B0F19 !important;
    color: #F1F5F9 !important;
  }

  html[data-mxb-theme="dark"] header {
    background: #111827 !important;
    border-bottom-color: #4F46E5 !important;
  }

  html[data-mxb-theme="dark"] header h1 {
    color: #F1F5F9 !important;
  }

  html[data-mxb-theme="dark"] section {
    background: #111827 !important;
    border-color: #1F2937 !important;
    box-shadow: none;
  }

  html[data-mxb-theme="dark"] label,
  html[data-mxb-theme="dark"] #g > b {
    color: #E2E8F0 !important;
  }

  html[data-mxb-theme="dark"] input,
  html[data-mxb-theme="dark"] select,
  html[data-mxb-theme="dark"] button {
    background: #0B0F19 !important;
    border-color: #334155 !important;
    color: #F1F5F9 !important;
  }

  html[data-mxb-theme="dark"] input[type=range] {
    background: transparent !important;
    border: 0 !important;
  }

  html[data-mxb-theme="dark"] button.go {
    background: #4F46E5 !important;
    color: #FFFFFF !important;
  }

  html[data-mxb-theme="dark"] button.go:hover:not(:disabled) {
    background: #4338CA !important;
  }

  html[data-mxb-theme="dark"] button.gr {
    background: #059669 !important;
    color: #FFFFFF !important;
  }

  html[data-mxb-theme="dark"] button.gr:hover:not(:disabled) {
    background: #047857 !important;
  }

  html[data-mxb-theme="dark"] #gal button {
    background: #1E293B !important;
    border-color: #334155 !important;
    color: #F1F5F9 !important;
  }

  html[data-mxb-theme="dark"] #gal button.on {
    outline: 4px solid #6366F1 !important;
  }

  html[data-mxb-theme="dark"] #msg {
    color: #CBD5E1 !important;
  }

  html[data-mxb-theme="dark"] #warn {
    color: #FBBF24 !important;
  }

  html[data-mxb-theme="dark"] canvas#cv {
    background: repeating-conic-gradient(#1E293B 0 25%, #0F172A 0 50%) 0 / 22px 22px !important;
  }

  /* Desktop: pin preview in place; scroll left controls and template gallery independently */
  @media (min-width: 801px) {
    html, body {
      height: 100%;
      overflow: hidden;
    }

    body {
      display: flex;
      flex-direction: column;
    }

    header {
      flex-shrink: 0;
    }

    main {
      flex: 1;
      min-height: 0;
      height: auto;
      overflow: hidden;
      display: grid;
      grid-template-columns: 320px 1fr;
      grid-template-rows: auto minmax(0, 1fr);
      grid-template-areas: "s p" "s g";
      gap: 14px;
      padding: 14px 16px;
    }

    #s {
      overflow-y: auto;
      overscroll-behavior: contain;
      min-height: 0;
      height: 100%;
      padding-bottom: 24px;
    }

    #p {
      min-height: 0;
      overflow: hidden;
    }

    canvas#cv {
      max-height: 38vh;
    }

    #g {
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
    }

    #gal {
      flex: 1;
      min-height: 0;
      max-height: none !important;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
  }
`;

export const NameCardMakerPage: React.FC = () => {
  const { isDark } = useTheme();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const syncIframeTheme = useCallback((dark: boolean) => {
    const iframe = iframeRef.current;
    if (!iframe) return;
    try {
      const doc = iframe.contentDocument;
      if (!doc || !doc.head || !doc.documentElement) return;

      let styleEl = doc.getElementById(HOST_THEME_STYLE_ID) as HTMLStyleElement | null;
      if (!styleEl) {
        styleEl = doc.createElement('style');
        styleEl.id = HOST_THEME_STYLE_ID;
        styleEl.textContent = HOST_THEME_CSS;
        doc.head.appendChild(styleEl);
      }

      doc.documentElement.setAttribute('data-mxb-theme', dark ? 'dark' : 'light');
    } catch {
      // Ignore if iframe document is not yet accessible
    }
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'নেম কার্ড মেকার | নিউজ ফটো কার্ড জেনারেটর';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    if (isLoaded) {
      syncIframeTheme(isDark);
    }
  }, [isDark, isLoaded, syncIframeTheme]);

  const handleLoad = () => {
    syncIframeTheme(isDark);
    setIsLoaded(true);
  };

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#F7F8FA] text-[#0F172A] dark:bg-[#0B0F19] dark:text-slate-100">
      <div className="shrink-0">
        <Navbar />
      </div>

      <main className="relative min-h-0 w-full flex-1 overflow-hidden">
        {!isLoaded && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 bg-[#F7F8FA] text-[#64748B] dark:bg-[#0B0F19] dark:text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin text-[#4F46E5]" />
            <span className="text-[14px] font-medium">নেম কার্ড মেকার লোড হচ্ছে...</span>
          </div>
        )}

        <iframe
          ref={iframeRef}
          src={NAME_CARD_TOOL_SRC}
          title="নেম কার্ড মেকার"
          sandbox="allow-scripts allow-same-origin allow-downloads allow-forms allow-modals allow-popups"
          onLoad={handleLoad}
          className="block h-full w-full border-0"
        />
      </main>
    </div>
  );
};
