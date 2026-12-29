function Loading() {
  return (
    <div className="glow grid min-h-screen place-items-center px-6 text-rail-foreground">
      <p role="status" className="flex items-center gap-3 text-lg">
        <span
          aria-hidden="true"
          className="size-6 animate-spin rounded-full border-2 border-white/30 border-t-white motion-reduce:animate-none"
        />
        Loading your session...
      </p>
    </div>
  );
}

export default Loading;
