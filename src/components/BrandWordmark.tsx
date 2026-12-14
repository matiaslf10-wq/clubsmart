export default function BrandWordmark({ size = 23 }: { size?: number }) {
  return (
    <span className="whitespace-nowrap font-extrabold leading-none tracking-tight" style={{ fontSize: size }}>
      Club<span className="brand-accent">Smart</span>
    </span>
  );
}
