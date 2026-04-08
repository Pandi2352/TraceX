interface LoaderProps {
  text?: string;
  fullPage?: boolean;
}

export default function Loader({ text = "Loading...", fullPage }: LoaderProps) {
  const content = (
    <div className="flex flex-col items-center justify-center gap-3">
      <div className="w-6 h-6 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
      <p className="text-xs text-text-muted">{text}</p>
    </div>
  );

  if (fullPage) {
    return <div className="flex items-center justify-center min-h-[60vh]">{content}</div>;
  }

  return <div className="flex items-center justify-center py-12">{content}</div>;
}
