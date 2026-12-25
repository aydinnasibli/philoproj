import "@/components/questions/questions.css";

export default function Loading() {
  return (
    <div className="qp min-h-page" aria-busy="true">
      <div className="page-container q-list">
        <p className="q-title">Questions</p>
        <div className="animate-pulse h-[40vw] max-h-[560px] bg-zinc-950/6 dark:bg-stone-100/6" />
      </div>
    </div>
  );
}
