// src/app/(site)/cooling/page.tsx
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import ACSeriesSection from "./ACSeriesSection";
import {
  CheckCircleIcon,
  PhoneIcon,
  ExclamationTriangleIcon,
  WrenchScrewdriverIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";

/**
 * Cooling Services Page
 * - Comprehensive AC services and installation
 * - Tempstar Elite dealer showcase
 * - Emergency repair emphasis
 * - Rich content with summer comfort focus
 */

export const metadata: Metadata = {
  title: "Cooling Services | 2 Seasons Heating & Cooling",
  description:
    "Expert air conditioning repair, maintenance, and installation in Wisconsin and Illinois. Tempstar Elite Dealer offering 24/7 emergency AC service. High-efficiency systems with up to 20 SEER2.",
};

export default function CoolingPage() {
  return (
    <div className="space-y-20">
      {/* HERO SECTION */}
      <section className="relative rounded-xl2 overflow-hidden min-h-[500px] flex items-center">
        <div className="absolute inset-0">
          <Image
            src="/images/homemade1.PNG"
            alt="Air conditioning service technician"
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/40" />

        <div className="relative z-10 px-6 md:px-12 py-24 max-w-4xl">
          <h1 className="text-5xl md:text-6xl font-bold text-white tracking-tight leading-tight drop-shadow-2xl">
            Expert Cooling Services
            <span className="block text-blue-400 mt-2">Beat the Heat</span>
          </h1>
          <p className="mt-6 text-xl md:text-2xl text-white font-medium max-w-2xl drop-shadow-lg">
            When summer temperatures soar, you need reliable air conditioning. From emergency repairs to
            energy-efficient installations, we keep you cool and comfortable all season long.
          </p>
          <div className="mt-8 space-y-3 text-white/90 text-lg drop-shadow">
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0" aria-hidden="true" />
              <span>24/7 Emergency AC Repair</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0" aria-hidden="true" />
              <span>Same-Day Service Available</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0" aria-hidden="true" />
              <span>High-Efficiency Systems (Up to 20 SEER2)</span>
            </div>
          </div>
          <div className="mt-10 flex gap-4">
            <a href="tel:+12625555555" className="btn btn-primary flex items-center gap-2">
              <PhoneIcon className="w-5 h-5" aria-hidden="true" />
              Call Now
            </a>
            <Link href="/schedule" className="btn btn-outline">
              Schedule Service
            </Link>
          </div>
        </div>
      </section>

      {/* WHAT WE OFFER */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Complete Cooling Solutions
          </h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            Whether your AC needs a quick fix, seasonal tune-up, or complete replacement,
            our certified technicians deliver expert service you can count on.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              title: "Emergency AC Repair",
              icon: ExclamationTriangleIcon,
              desc: "AC down during a heat wave? We're available 24/7 for emergency air conditioning repairs. Most service calls completed same-day with our fully-stocked service trucks.",
              features: [
                "24/7 emergency dispatch",
                "No overtime charges",
                "Upfront pricing",
                "90-day repair warranty"
              ]
            },
            {
              title: "AC Maintenance",
              icon: WrenchScrewdriverIcon,
              desc: "Regular AC maintenance prevents breakdowns, improves efficiency, and extends your system's lifespan. Our comprehensive tune-ups ensure peak cooling performance all summer.",
              features: [
                "15-point inspection",
                "Refrigerant level check",
                "Coil cleaning",
                "Priority scheduling"
              ]
            },
            {
              title: "New AC Installation",
              icon: SparklesIcon,
              desc: "Upgrading to a high-efficiency air conditioner can cut your cooling costs in half. We'll help you select the perfect system and ensure flawless installation.",
              features: [
                "Free in-home estimates",
                "Load calculations",
                "Rebate assistance",
                "Up to 10-year warranty"
              ]
            }
          ].map((service) => (
            <div key={service.title} className="glass rounded-xl2 p-8">
              <div className="flex justify-center mb-4">
                <service.icon className="w-16 h-16 text-blue-400" aria-hidden="true" />
              </div>
              <h3 className="text-2xl font-semibold mb-4">{service.title}</h3>
              <p className="text-white/80 leading-relaxed mb-6">{service.desc}</p>
              <ul className="space-y-2">
                {service.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-white/75">
                    <span className="text-blue-400 mt-1">→</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* TEMPSTAR AC SERIES - Interactive Dropdowns */}
      <ACSeriesSection />

      {/* SEER EXPLAINED */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-center">
            Understanding SEER2 Ratings
          </h2>
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <p className="text-lg text-white/85 leading-relaxed mb-4">
                SEER2 (Seasonal Energy Efficiency Ratio) measures how efficiently your air conditioner
                uses electricity. The higher the SEER2 rating, the less energy your system consumes,
                which translates to lower utility bills.
              </p>
              <p className="text-lg text-white/85 leading-relaxed mb-6">
                As of 2023, the minimum SEER2 for new air conditioners is 13.4 in northern regions.
                Upgrading from an old 10 SEER system to a modern 16+ SEER2 system can cut your
                cooling costs by 35-50%.
              </p>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <h4 className="font-semibold">14-16 SEER2: Good Efficiency</h4>
                    <p className="text-white/75 text-sm">Cost-effective upgrade with noticeable savings</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <h4 className="font-semibold">17-19 SEER2: High Efficiency</h4>
                    <p className="text-white/75 text-sm">Premium comfort with maximum savings</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <h4 className="font-semibold">20+ SEER2: Elite Efficiency</h4>
                    <p className="text-white/75 text-sm">Top-tier performance with variable-speed technology</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-white/5 rounded-xl p-8 border border-white/10">
              <h3 className="text-2xl font-bold mb-6">Estimated Annual Savings</h3>
              <div className="space-y-4">
                {[
                  { old: "10 SEER", new: "14 SEER2", savings: "$250-400" },
                  { old: "10 SEER", new: "16 SEER2", savings: "$350-550" },
                  { old: "10 SEER", new: "18 SEER2", savings: "$450-700" },
                  { old: "13 SEER", new: "18 SEER2", savings: "$250-400" }
                ].map((item) => (
                  <div key={item.old + item.new} className="flex justify-between items-center p-4 bg-white/5 rounded-lg">
                    <div>
                      <p className="text-sm text-white/70">{item.old} → {item.new}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-blue-400 font-semibold">{item.savings}/year</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-white/60 text-sm mt-4">
                *Savings estimates based on average Wisconsin/Illinois cooling season and $0.14/kWh electricity rate.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BRANDS WE SERVICE */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            All Major Brands Serviced
          </h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            Our certified technicians can service and repair any brand of air conditioning system.
            We carry parts for all major manufacturers.
          </p>
        </div>

        <div className="glass rounded-xl2 p-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {[
              "Tempstar", "Carrier", "Trane", "Lennox",
              "Rheem", "Goodman", "York", "Amana",
              "Bryant", "American Standard", "Payne", "Coleman",
              "Heil", "Daikin", "Mitsubishi", "Fujitsu"
            ].map((brand) => (
              <div key={brand} className="p-4 bg-white/5 rounded-xl border border-white/10">
                <p className="font-semibold text-lg">{brand}</p>
              </div>
            ))}
          </div>
          <p className="text-center text-white/70 mt-8">
            Don&apos;t see your brand? Contact us — we service virtually all residential AC systems.
          </p>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-8 text-center">
            Why Choose 2 Seasons for Cooling?
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            {[
              {
                title: "EPA-Certified Technicians",
                desc: "All our technicians hold EPA Section 608 certification for safe refrigerant handling. We stay current on R-410A and R-32 refrigerant systems."
              },
              {
                title: "Transparent Pricing",
                desc: "You'll receive an upfront, detailed estimate before any work begins. No hidden fees, no pressure tactics — just honest recommendations."
              },
              {
                title: "Same-Day Service",
                desc: "Most AC repairs are completed in a single visit. Our service trucks carry over 1,500 common parts for immediate fixes."
              },
              {
                title: "100% Satisfaction Guaranteed",
                desc: "We stand behind our work. If you're not completely satisfied, we'll make it right or refund your money."
              },
              {
                title: "10-Year Warranties",
                desc: "Tempstar Elite Dealer status gives you access to extended 10-year parts and compressor warranties on qualifying systems."
              },
              {
                title: "Flexible Financing",
                desc: "Affordable monthly payment plans available on new AC installations. Don't let budget concerns keep you hot."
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
            Air Conditioning FAQs
          </h2>
        </div>

        <div className="space-y-6 max-w-4xl mx-auto">
          {[
            {
              q: "How often should I service my air conditioner?",
              a: "We recommend annual AC maintenance in the spring before the cooling season begins. Regular tune-ups improve efficiency, prevent breakdowns, and extend your system's lifespan by years."
            },
            {
              q: "What's the lifespan of an air conditioner?",
              a: "Most air conditioners last 12-15 years with proper maintenance. If your AC is over 10 years old and requiring frequent repairs, replacement may be more cost-effective than continued repairs."
            },
            {
              q: "Why isn't my AC cooling effectively?",
              a: "Common causes include: dirty air filters, low refrigerant, dirty coils, blocked condensate drain, or failing compressor. Our technicians can diagnose the exact issue and recommend the best solution."
            },
            {
              q: "How much does a new air conditioner cost?",
              a: "AC replacement costs vary based on system size, efficiency rating, and installation complexity. Most residential systems range from $3,500-$8,000 installed. We offer free in-home estimates with transparent pricing."
            },
            {
              q: "Do you offer emergency AC service?",
              a: "Yes! We're available 24/7 for emergency air conditioning repairs. No overtime charges — we believe fair pricing shouldn't depend on when your AC breaks down. Call (262) 555-5555 anytime."
            },
            {
              q: "What rebates are available for new AC systems?",
              a: "Wisconsin and Illinois offer rebates for high-efficiency cooling systems through Focus on Energy and utility programs. We'll help you identify all available rebates and handle the application process."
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
        <div className="glass rounded-xl2 p-8 md:p-12 text-center bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border-blue-500/30">
          <div className="flex items-center justify-center gap-3 mb-4">
            <SparklesIcon className="w-10 h-10 text-blue-400" aria-hidden="true" />
            <h2 className="text-3xl md:text-4xl font-bold">
              AC Not Working?
            </h2>
          </div>
          <p className="text-xl text-white/90 mb-6 max-w-2xl mx-auto">
            Don&apos;t sweat it. Our emergency cooling repair technicians are available 24/7
            to restore comfort to your home.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <a href="tel:+12625555555" className="btn btn-primary flex items-center gap-2">
              <PhoneIcon className="w-5 h-5" aria-hidden="true" />
              Call (262) 555-5555
            </a>
            <Link href="/schedule" className="btn btn-outline">
              Schedule Service Online
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
