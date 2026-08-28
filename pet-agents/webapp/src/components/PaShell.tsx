import PaLogo from "./PaLogo";

interface Props {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  footnote?: string;
}

export default function PaShell({ eyebrow, title, children, footnote }: Props) {
  return (
    <div className="pa-page">
      <div className="pa-wrap">
        <div className="pa-header">
          <div className="pa-logo-box">
            <PaLogo />
          </div>
          <div>
            <p className="pa-eyebrow">{eyebrow}</p>
            <h1 className="pa-main-title">{title}</h1>
          </div>
        </div>
        {children}
        {footnote && <p className="pa-footnote">{footnote}</p>}
      </div>
    </div>
  );
}
