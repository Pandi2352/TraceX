export default function Footer() {
  return (
    <footer className="fixed bottom-0 left-0 right-0 z-20 h-8 flex items-center justify-center bg-white border-t border-border text-[10px] text-text-muted">
      © {new Date().getFullYear()} TraceX · Built for teams that ship
    </footer>
  );
}
