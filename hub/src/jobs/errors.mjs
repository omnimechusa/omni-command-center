export class JobBlocked extends Error {
  constructor(code) { super(code); this.name='JobBlocked'; this.code=code; }
}
export function requireValue(value,code) { if(!value) throw new JobBlocked(code); return value; }
export const errorCode=error=>error instanceof JobBlocked?error.code:'job_failed';
