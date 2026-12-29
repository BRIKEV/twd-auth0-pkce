import { cn } from "@/lib/utils";

interface AvatarProps {
  name?: string;
  picture?: string;
  className?: string;
}

const Avatar = ({ name = "", picture, className }: AvatarProps) => {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");

  // Decorative: the name is always written next to it
  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-lavender text-sm font-medium text-rail",
        className
      )}
    >
      {initials || "?"}
      {picture ? (
        <img
          key={picture}
          src={picture}
          alt=""
          className="absolute inset-0 size-full object-cover"
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
      ) : null}
    </span>
  );
};

export default Avatar;
