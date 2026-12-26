export default function PageHero({ title, lead, eyebrow }) {
  return (<section className="shero"><div className="wrap">{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h1>{title}</h1>{lead && <p>{lead}</p>}</div></section>);
}
