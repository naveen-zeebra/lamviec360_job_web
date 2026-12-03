"use client";

export default function Container({
  editorial = true,
  className = "",
  as: Component = "div",
  children,
  ...rest
}) {
  const baseClass = editorial ? "container" : "mx-auto max-w-[1200px] px-4 sm:px-6";
  return (
    <Component className={`${baseClass} ${className}`.trim()} {...rest}>
      {children}
    </Component>
  );
}
