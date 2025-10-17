// src/app/(site)/heating/page.tsx
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import FurnaceSeriesSection from "./FurnaceSeriesSection";
import AFUERatingSection from "./AFUERatingSection";

/**
 * Heating Services Page
 * - Comprehensive furnace services and installation
 * - Tempstar Elite dealer showcase
 * - Emergency repair emphasis
 * - Rich content with Wisconsin climate focus
 */

export const metadata: Metadata = {
  title: "Heating Services | 2 Seasons Heating & Cooling",
  description:
    "Expert furnace repair, maintenance, and installation in Wisconsin and Illinois. Tempstar Elite Dealer offering 24/7 emergency heating service. Gas, electric, and heat pump systems.",
};

export default function HeatingPage() {
  return (
    <div className="space-y-20">
      {/* HERO SECTION */}
      <section className="relative rounded-xl2 overflow-hidden min-h-[500px] flex items-center">
        <div className="absolute inset-0">
          <Image
            src="/images/homemade1.PNG"
            alt="Heating service technician"
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/40" />

        <div className="relative z-10 px-6 md:px-12 py-24 max-w-4xl">
          <h1 className="text-5xl md:text-6xl font-bold text-white tracking-tight leading-tight drop-shadow-2xl">
            Expert Heating Services
            <span className="block text-blue-400 mt-2">Reliable Heat When You Need It Most</span>
          </h1>
          <p className="mt-6 text-xl md:text-2xl text-white font-medium max-w-2xl drop-shadow-lg">
            Premium Tempstar® furnaces backed by expert installation and service. From emergency repairs
            to new installations, we keep your family warm and comfortable all season long.
          </p>
          <div className="mt-8 space-y-3 text-white/90 text-lg drop-shadow">
            <div className="flex items-center gap-2">
              <span className="text-blue-400 text-xl">✓</span>
              <span>24/7 Emergency Furnace Repair</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-blue-400 text-xl">✓</span>
              <span>Same-Day Service Available</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-blue-400 text-xl">✓</span>
              <span>All Major Brands Serviced</span>
            </div>
          </div>
          <div className="mt-10 flex gap-4">
            <a href="tel:+12625555555" className="btn btn-primary" style={{ width: '240px' }}>
              📞 Call Now
            </a>
            <Link href="/schedule" className="btn btn-outline" style={{ width: '240px' }}>
              Schedule Service
            </Link>
          </div>
        </div>
      </section>

      {/* WHAT WE OFFER */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Complete Heating Solutions
          </h2>
          <p className="text-xl opacity-80 max-w-3xl mx-auto">
            Whether you need a quick repair, seasonal maintenance, or a complete system replacement,
            our factory-certified technicians have you covered.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              title: "Emergency Repair",
              icon: "🚨",
              desc: "Furnace down in the middle of the night? We're available 24/7 for emergency heating repairs. Most service calls completed same-day with our fully-stocked trucks.",
              features: [
                "24/7 emergency dispatch",
                "No overtime charges",
                "Upfront pricing",
                "90-day repair warranty"
              ]
            },
            {
              title: "Maintenance & Tune-Ups",
              icon: "🔧",
              desc: "Regular maintenance extends your furnace's lifespan and prevents costly breakdowns. Our comprehensive tune-ups ensure peak efficiency all winter long.",
              features: [
                "20-point inspection",
                "Carbon monoxide testing",
                "Filter replacement",
                "Priority scheduling"
              ]
            },
            {
              title: "New Installations",
              icon: "⚡",
              desc: "Upgrading to a new high-efficiency furnace can save you hundreds on heating bills. We'll help you choose the perfect system for your home and budget.",
              features: [
                "Free in-home estimates",
                "Load calculations",
                "Rebate assistance",
                "Lifetime warranty options"
              ]
            }
          ].map((service) => (
            <div key={service.title} className="glass rounded-xl2 p-8">
              <div className="text-6xl mb-4">{service.icon}</div>
              <h3 className="text-2xl font-semibold mb-4">{service.title}</h3>
              <p className="opacity-80 leading-relaxed mb-6">{service.desc}</p>
              <ul className="space-y-2">
                {service.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 opacity-75">
                    <span className="text-blue-400 mt-1">→</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* TEMPSTAR FURNACE SERIES - Interactive Dropdowns */}
      <FurnaceSeriesSection />

      {/* AFUE RATINGS EDUCATION */}
      <AFUERatingSection />

      {/* BRANDS WE SERVICE */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            All Major Brands Serviced
          </h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            Our technicians are trained and certified to service all major heating brands.
            No matter what system you have, we can keep it running efficiently.
          </p>
        </div>

        <div className="glass rounded-xl2 p-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {[
              "Tempstar", "Carrier", "Trane", "Lennox",
              "Rheem", "Goodman", "York", "Amana",
              "Bryant", "American Standard", "Payne", "Coleman",
              "Heil", "Daikin", "Mitsubishi", "Bosch"
            ].map((brand) => (
              <div key={brand} className="p-4 bg-white/5 rounded-xl border border-white/10">
                <p className="font-semibold text-lg">{brand}</p>
              </div>
            ))}
          </div>
          <p className="text-center text-white/70 mt-8">
            Don&apos;t see your brand? Contact us — we service virtually all residential heating systems.
          </p>
        </div>
      </section>

      {/* WHY CHOOSE US FOR HEATING */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-8 text-center">
            Why Trust 2 Seasons with Your Heating?
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            {[
              {
                title: "Factory-Certified Technicians",
                desc: "Our team completes ongoing training on the latest heating technology. We're certified by Tempstar, NATE, and EPA for refrigerant handling."
              },
              {
                title: "Transparent, Upfront Pricing",
                desc: "You'll know the exact cost before we start work. No hidden fees, no surprises. We offer free estimates on all new installations."
              },
              {
                title: "Same-Day Service",
                desc: "Most heating repairs are completed in a single visit. Our trucks carry over 2,000 common parts so we can fix your furnace fast."
              },
              {
                title: "100% Satisfaction Guaranteed",
                desc: "If you're not completely satisfied with our work, we'll make it right. Your comfort and trust are our top priorities."
              },
              {
                title: "Lifetime Warranty Options",
                desc: "Select Tempstar systems come with lifetime heat exchanger warranties when installed by Elite Dealers like us."
              },
              {
                title: "Flexible Financing Available",
                desc: "Don't let budget concerns keep you cold. We offer flexible financing options on new furnace installations."
              }
            ].map((item) => (
              <div key={item.title} className="flex gap-4">
                <span className="text-blue-400 text-2xl flex-shrink-0">→</span>
                <div>
                  <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
                  <p className="text-white/75 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Heating Service FAQs
          </h2>
        </div>

        <div className="space-y-6 max-w-4xl mx-auto">
          {[
            {
              q: "How often should I have my furnace serviced?",
              a: "We recommend annual maintenance before the heating season begins (typically September or October). Regular tune-ups extend your furnace's lifespan, improve efficiency, and catch small issues before they become expensive repairs."
            },
            {
              q: "What's the average lifespan of a furnace?",
              a: "Most furnaces last 15-20 years with proper maintenance. If your furnace is over 15 years old and requiring frequent repairs, it may be more cost-effective to replace it with a high-efficiency model."
            },
            {
              q: "Why is my furnace making strange noises?",
              a: "Common noises include: rattling (loose parts), squealing (belt issues), rumbling (burner problems), or banging (delayed ignition). Any unusual sounds should be inspected by a professional to prevent further damage."
            },
            {
              q: "How can I lower my heating bills?",
              a: "Tips include: upgrading to a high-efficiency furnace (95%+ AFUE), installing a programmable thermostat, sealing ductwork leaks, adding insulation, and scheduling annual maintenance. We can perform an energy audit to identify savings opportunities."
            },
            {
              q: "Do you offer emergency service?",
              a: "Yes! We're available 24/7 for emergency heating repairs. No overtime charges — we believe fair pricing shouldn't depend on the time of day. Call (262) 555-5555 anytime."
            },
            {
              q: "What rebates are available for new furnaces?",
              a: "Wisconsin and Illinois offer various rebates for high-efficiency heating systems through Focus on Energy and utility companies. We'll help you identify all available rebates and handle the paperwork."
            }
          ].map((faq) => (
            <div key={faq.q} className="glass rounded-xl2 p-6">
              <h3 className="text-xl font-semibold mb-3">{faq.q}</h3>
              <p className="text-white/80 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* EMERGENCY CTA */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12 text-center bg-gradient-to-r from-red-500/10 to-blue-500/10 border-red-500/30">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            <span className="text-red-400">🚨</span> Furnace Not Working?
          </h2>
          <p className="text-xl text-white/90 mb-6 max-w-2xl mx-auto">
            Don&apos;t wait in the cold. Our emergency heating repair technicians are standing by
            24/7 to restore warmth and comfort to your home.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <a href="tel:+12625555555" className="btn btn-primary" style={{ width: '240px' }}>
              📞 Call (262) 555-5555
            </a>
            <Link href="/schedule" className="btn btn-outline" style={{ width: '240px' }}>
              Schedule Service Online
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

