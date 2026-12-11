import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage, listMaterials, type Material } from './api';

export function useMaterials(enabled = true, load = listMaterials) {
  const request = useRef<AbortController | null>(null);
  const [state, setState] = useState<{ loading: boolean; files: Material[]; error: string }>({ loading: true, files: [], error: '' });
  const reload = useCallback(async () => {
    request.current?.abort();
    const current = new AbortController(); request.current = current;
    setState({ loading: true, files: [], error: '' });
    try {
      const files = await load(current.signal);
      if (!current.signal.aborted) setState({ loading: false, files, error: '' });
    } catch (error) {
      if (!current.signal.aborted) setState({ loading: false, files: [], error: errorMessage(error) });
    }
  }, [load]);
  useEffect(() => {
    if (!enabled) return;
    void reload();
    return () => request.current?.abort();
  }, [enabled, reload]);
  return { ...state, reload };
}
