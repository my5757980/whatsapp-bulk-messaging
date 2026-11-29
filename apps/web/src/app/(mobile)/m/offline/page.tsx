// Feature 011 (contracts/service-worker.md §2): shown when the app is opened offline before its screens
// were ever saved on this phone.
export default function OfflinePage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-lg font-semibold">You&apos;re offline</h1>
      <p className="text-sm text-muted-foreground">Connect to the internet and open the app again. Chats you have opened before stay readable offline.</p>
      <a href="/m" className="rounded-md border px-4 py-3 text-sm font-medium">
        Try again
      </a>
    </main>
  );
}
