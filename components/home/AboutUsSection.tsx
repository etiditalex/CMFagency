const VISION =
  "To be the driving force behind businesses' success in a dynamic and ever-evolving market landscape.";

const MISSION =
  "To harness marketing as the catalyst for change and innovation, empowering businesses to thrive and define their existence in the marketplace.";

const PROMISE_ITEMS = [
  "Plan events with care from first brief to last guest.",
  "Promote brands with digital marketing that stays relevant.",
  "Grow results through Fusion Xpress ticketing and campaign tools.",
];

export default function AboutUsSection() {
  return (
    <section
      className="home-about bg-primary-50 py-8 sm:py-14 md:py-16 lg:py-20"
      aria-label="About us"
    >
      <div className="mx-auto w-full max-w-[90rem] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-5 sm:gap-6 md:grid-cols-3 lg:gap-8">
          <article className="flex flex-col items-center border-t-2 text-primary-800 border-primary-100 bg-white px-6 py-8 text-center  sm:px-8 sm:py-12 lg:px-10 lg:py-14">
            <span aria-hidden="true" className="mb-3 font-serif text-4xl italic leading-none opacity-80">01</span>
            <h3 className="mb-2 font-montserrat text-xl font-bold text-gray-900 sm:text-2xl">Our Vision</h3>
            <p className="mb-5 font-semibold text-secondary-600">Market to thrive</p>
            <p className="max-w-xs text-[0.95rem] leading-relaxed text-gray-600">{VISION}</p>
          </article>

          <article className="flex flex-col items-center border-t-2 text-primary-800 border-primary-300 bg-white px-6 py-8 text-center  sm:px-8 sm:py-12 lg:px-10 lg:py-14">
            <span aria-hidden="true" className="mb-3 font-serif text-4xl italic leading-none opacity-80">02</span>
            <h3 className="mb-2 font-montserrat text-xl font-bold text-gray-900 sm:text-2xl">Our Mission</h3>
            <p className="mb-5 font-semibold text-secondary-600">Market to exist</p>
            <p className="max-w-xs text-[0.95rem] leading-relaxed text-gray-600">{MISSION}</p>
          </article>

          <article className="flex flex-col items-center border-t-2 text-primary-800 border-primary-100 bg-white px-6 py-8 text-center  sm:px-8 sm:py-12 lg:px-10 lg:py-14">
            <span aria-hidden="true" className="mb-3 font-serif text-4xl italic leading-none opacity-80">03</span>
            <h3 className="mb-2 font-montserrat text-xl font-bold text-gray-900 sm:text-2xl">Our Promise</h3>
            <p className="mb-5 font-semibold text-secondary-600">Plan • Promote • Grow</p>
            <ul className="mx-auto w-fit max-w-xs space-y-2.5 text-left text-[0.95rem] leading-relaxed text-gray-600">
              {PROMISE_ITEMS.map((item) => (
                <li key={item} className="flex !text-left gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-secondary-500" aria-hidden />
                  <span className="!text-left">{item}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}
