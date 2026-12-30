export default function SectionPage({ title }) {
  return (
    <div className="mx-auto max-w-[1380px]">
      <div className="rounded-2xl border border-sky-400/30 bg-[#061742]/80 p-6 shadow-[0_0_24px_rgba(37,99,235,0.15)] backdrop-blur-md">
        <h1 className="text-[20px] font-semibold tracking-tight text-white">
          {title}
        </h1>
        <p className="mt-1 text-[13px] font-normal text-sky-200/75">
          This section is ready for {title.toLowerCase()} management.
        </p>
      </div>
    </div>
  )
}
