import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { ToolShell } from './tool/ToolShell';
import { Empty, PickFile, plain } from './tool/controls';
import { Notes, notesAsText } from './tool/Notes';

type UploadState = 'idle' | 'uploading' | 'analyzing' | 'success' | 'error' | 'quota_exceeded';
type AnalysisResult = Record<string, unknown>;

export const ImageAnalyzer = () => {
  const [state, setState] = useState<UploadState>('idle');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [cachedMessage, setCachedMessage] = useState('');
  const [copied, setCopied] = useState(false);
  const working = state === 'uploading' || state === 'analyzing';

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const open = (selected: File) => {
    if (working) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      setErrorMsg('Unsupported file type. Use JPEG, PNG or WEBP.');
      setState('error');
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setErrorMsg('File is too large. Maximum size is 5MB.');
      setState('error');
      return;
    }
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    void submitAnalysis(selected);
  };

  const submitAnalysis = async (fileToUpload: File) => {
    setState('uploading');
    setCachedMessage('');
    setErrorMsg('');
    setResult(null);

    const formData = new FormData();
    formData.append('image', fileToUpload);

    try {
      setState('analyzing');

      // Send auth token if user is logged in
      const headers: Record<string, string> = {};
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        headers['Authorization'] = `Bearer ${session.access_token}`;
      }

      const res = await fetch('/api/decode', {
        method: 'POST',
        headers,
        body: formData,
      });

      const contentType = res.headers.get('content-type');
      let data;

      if (contentType && contentType.includes('application/json')) {
        data = await res.json();
      } else {
        const text = await res.text();
        throw new Error(`Server returned non-JSON response (${res.status}): ${text.substring(0, 50)}...`);
      }

      if (!res.ok) {
        if (res.status === 429) {
          setState('quota_exceeded');
          setErrorMsg(data.error || 'Daily analysis quota exceeded.');
        } else {
          setState('error');
          setErrorMsg(data.error || `The analysis failed (${res.status}). Try again in a moment.`);
        }
        return;
      }

      setResult(data.result);
      if (data.status === 'cached') {
        setCachedMessage(data.message);
      }
      setState('success');
    } catch (err: any) {
      const fullUrl = new URL('/api/decode', window.location.href).toString();
      console.error('Analysis error at ' + fullUrl + ':', err);
      setState('error');
      setErrorMsg('The image could not be studied right now. Check your connection and try again.');
    }
  };

  const reset = () => {
    setState('idle');
    setFile(null);
    setPreview(null);
    setResult(null);
    setErrorMsg('');
    setCachedMessage('');
  };
  const copy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(notesAsText(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg('The browser blocked the clipboard. Save the notes as a file instead.');
    }
  };
  const saveAs = (text: string, type: string, extension: string) => {
    const url = URL.createObjectURL(new Blob([text], { type }));
    Object.assign(document.createElement('a'), { href: url, download: `${file?.name.replace(/\.\w+$/, '') || 'image'}-notes.${extension}` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 20_000);
  };

  return (
    <section>
      <ToolShell
        href="/visual-protocol/"
        settingsLabel="Notes"
        saveDisabled={!result}
        save={[
          { name: 'Copy the notes', run: copy },
          { name: 'Text file', note: 'TXT', run: () => saveAs(notesAsText(result!), 'text/plain', 'txt') },
          { name: 'Data for other tools', note: 'JSON', run: () => saveAs(JSON.stringify(result, null, 2), 'application/json', 'json') },
        ]}
        onDropFile={open}
        error={state === 'error' || state === 'quota_exceeded' || (result && errorMsg) ? errorMsg : ''}
        status={working ? 'Studying your image. This takes a few seconds.' : copied ? 'Notes copied.' : cachedMessage}
        local={false}
        privacy="This tool sends your image to an AI model to read it."
        bring={preview && (
          <>
            <PickFile grow disabled={working} accept="image/jpeg,image/png,image/webp" label="Study another image" onFile={open} />
            <button type="button" className={plain} disabled={working} onClick={reset}>Reset</button>
          </>
        )}
        settings={
          <div className="grid gap-5 lg:max-h-[min(66vh,700px)] lg:overflow-y-auto lg:pr-1">
            <h2 className="text-[17px] font-bold text-white">Visual Breakdown</h2>
            {result ? <Notes data={result} /> : <p className="text-[15px] leading-relaxed text-gray-300">{working ? 'Reading composition, color and light…' : 'Composition, color, light and style will appear here, in words you can use in a brief.'}</p>}
          </div>
        }
      >
        {preview ? (
          <img src={preview} alt="The image you are studying" className={`h-full w-full object-contain transition-opacity ${working ? 'opacity-50' : ''}`} />
        ) : (
          <Empty title="Drop an image here" note="JPEG, PNG or WEBP, up to 5MB.">
            <PickFile accept="image/jpeg,image/png,image/webp" label="Upload an image" onFile={open} />
          </Empty>
        )}
        {working && <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1.5 animate-pulse bg-brutal-neon-cyan" />}
      </ToolShell>
    </section>
  );
};
