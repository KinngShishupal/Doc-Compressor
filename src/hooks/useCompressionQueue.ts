import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DocCompressor,
  type CompressionResult,
  type PickedFile,
} from '../native/docCompressor';
import { settingsKey, type CompressionSettings } from '../compressionSettings';
import { errorMessage } from '../utils/format';

export type JobStatus = 'queued' | 'working' | 'done' | 'error';

export type Job = {
  id: string;
  file: PickedFile;
  status: JobStatus;
  progress: number;
  result?: CompressionResult;
  error?: string;
  /** settingsKey() of the settings the current result was produced with. */
  settingsKey?: string;
};

let counter = 0;
const newId = () => `job${Date.now().toString(36)}${(counter++).toString(36)}`;

/** Holds picked files and compresses queued ones one at a time. */
export function useCompressionQueue(settings: CompressionSettings) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const running = useRef(false);
  const jobsRef = useRef(jobs);
  jobsRef.current = jobs;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const patch = useCallback((id: string, changes: Partial<Job>) => {
    setJobs(list => list.map(j => (j.id === id ? { ...j, ...changes } : j)));
  }, []);

  useEffect(
    () =>
      DocCompressor.onProgress((jobId, progress) => {
        setJobs(list =>
          list.map(j =>
            j.id === jobId && j.status === 'working' ? { ...j, progress } : j,
          ),
        );
      }),
    [],
  );

  const runQueue = useCallback(async () => {
    if (running.current) {
      return;
    }
    running.current = true;
    try {
      for (;;) {
        const next = jobsRef.current.find(j => j.status === 'queued');
        if (!next) {
          break;
        }
        const jobSettings = settingsRef.current;
        patch(next.id, { status: 'working', progress: 0, error: undefined });
        // Keep the ref in sync before the next find(), state updates are async.
        jobsRef.current = jobsRef.current.map(j =>
          j.id === next.id ? { ...j, status: 'working' } : j,
        );
        try {
          const result = await DocCompressor.compress(next.id, next.file, jobSettings);
          patch(next.id, { status: 'done', progress: 1, result, settingsKey: settingsKey(jobSettings) });
        } catch (e) {
          patch(next.id, { status: 'error', error: errorMessage(e) });
        }
      }
    } finally {
      running.current = false;
    }
  }, [patch]);

  const addFiles = useCallback((files: PickedFile[]) => {
    if (files.length === 0) {
      return;
    }
    const added: Job[] = files.map(file => ({
      id: newId(),
      file,
      status: 'queued',
      progress: 0,
    }));
    setJobs(list => [...added, ...list]);
    jobsRef.current = [...added, ...jobsRef.current];
    runQueue();
  }, [runQueue]);

  /** Compress again (e.g. after changing the level, or after an error). */
  const retry = useCallback(
    (id: string) => {
      const update = (j: Job): Job =>
        j.id === id
          ? { ...j, status: 'queued', progress: 0, error: undefined, result: undefined }
          : j;
      setJobs(list => list.map(update));
      jobsRef.current = jobsRef.current.map(update);
      runQueue();
    },
    [runQueue],
  );

  const remove = useCallback((id: string) => {
    setJobs(list => list.filter(j => j.id !== id || j.status === 'working'));
    jobsRef.current = jobsRef.current.filter(
      j => j.id !== id || j.status === 'working',
    );
  }, []);

  const clear = useCallback(() => {
    const busy = jobsRef.current.filter(j => j.status === 'working');
    setJobs(busy);
    jobsRef.current = busy;
    if (busy.length === 0) {
      DocCompressor.clearCache().catch(() => {});
    }
  }, []);

  return { jobs, addFiles, retry, remove, clear };
}
