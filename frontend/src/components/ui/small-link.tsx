const SmallLink = ({
  children,
  href,
  external,
  title,
}: {
  children: React.ReactNode;
  href: string;
  external?: boolean;
  title?: string;
}) => {
  return (
    <a
      href={href}
      title={title}
      aria-label={title}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="flex items-center justify-center w-8 h-8 text-orange-300 transition-transform bg-black rounded-full cursor-pointer hover:scale-110 hover:text-orange-400"
    >
      {children}
    </a>
  );
};

export default SmallLink;
