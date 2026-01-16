import Topbar from "../components/layout/Topbar";

type PlaceholderProps = {
  title: string;
  description?: string;
};

export default function Placeholder({ title, description }: PlaceholderProps) {
  return (
    <>
      <Topbar title={title} description={description} />
      <section className="notice">Content coming soon.</section>
    </>
  );
}
