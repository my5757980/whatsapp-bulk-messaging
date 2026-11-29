import { PhoneShell } from '@/components/mobile/shell';

// Feature 011 (research R2): every phone screen is this one page; the shell reads the screen from the
// path after it loads, so the cached page opens any screen offline.
export default function PhoneAppPage() {
  return <PhoneShell />;
}
