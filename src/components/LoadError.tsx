import { Button } from "./ui/button";

const LoadError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div role="alert" className="flex flex-wrap items-center gap-4 rounded-lg border border-destructive p-4">
    <p>{message}</p>
    <Button variant="outline" onClick={onRetry}>
      Try again
    </Button>
  </div>
);

export default LoadError;
