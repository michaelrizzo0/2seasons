// src/app/(site)/mini-splits/page.tsx
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import MiniSplitBrandsSection from "./MiniSplitBrandsSection";
import {
  CheckCircleIcon,
  PhoneIcon,
  Squares2X2Icon,
  SpeakerXMarkIcon,
  FireIcon,
  BoltIcon,
  CurrencyDollarIcon,
  CloudIcon,
  SparklesIcon,
  RectangleStackIcon,
} from "@heroicons/react/24/outline";

/**
 * Mini-Splits / Ductless Systems Page
 * - Comprehensive ductless HVAC information
 * - Mitsubishi, Daikin, Fujitsu brands
 * - Zone control benefits
 * - Rich content with installation focus
 */

export const metadata: Metadata = {
  title: "Ductless Mini-Split Systems | 2 Seasons Heating & Cooling",
  description:
    "Expert ductless mini-split installation and service in Wisconsin and Illinois. Mitsubishi Diamond Contractor. Perfect for room additions, garages, and whole-home zoned comfort.",
};

export default function MiniSplitsPage() {
  return (
    <div className="space-y-20">
      {/* HERO SECTION */}
      <section className="relative rounded-xl2 overflow-hidden min-h-[500px] flex items-center">
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-blue-500/10">
          <Image
            src="/images/homemade1.PNG"
            alt="Ductless mini-split installation"
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/40" />

        <div className="relative z-10 px-6 md:px-12 py-24 max-w-4xl">
          <h1 className="text-5xl md:text-6xl font-bold text-white tracking-tight leading-tight drop-shadow-2xl">
            Ductless Mini-Split Systems
            <span className="block text-blue-400 mt-2">Comfort Without the Ducts</span>
          </h1>
          <p className="mt-6 text-xl md:text-2xl text-white font-medium max-w-2xl drop-shadow-lg">
            Perfect for room additions, garages, sunrooms, and whole-home zoned comfort. Whisper-quiet,
            energy-efficient heating and cooling where you need it most.
          </p>
          <div className="mt-8 space-y-3 text-white/90 text-lg drop-shadow">
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0" aria-hidden="true" />
              <span>Mitsubishi Diamond Contractor</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0" aria-hidden="true" />
              <span>Up to 26 SEER2 Efficiency</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0" aria-hidden="true" />
              <span>Heats Down to -13°F</span>
            </div>
          </div>
          <div className="mt-10 flex gap-4">
            <Link href="/schedule" className="btn btn-primary">
              Get Free Estimate
            </Link>
            <a href="tel:+12625555555" className="btn btn-outline flex items-center gap-2">
              <PhoneIcon className="w-5 h-5" aria-hidden="true" />
              Call Now
            </a>
          </div>
        </div>
      </section>

      {/* WHAT ARE MINI-SPLITS */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-center">
            What Are Ductless Mini-Split Systems?
          </h2>
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <p className="text-lg text-white/85 leading-relaxed mb-4">
                Mini-split systems provide heating and cooling without traditional ductwork. Each indoor
                unit connects to an outdoor compressor via a small refrigerant line, allowing you to
                control temperature independently in each room or zone.
              </p>
              <p className="text-lg text-white/85 leading-relaxed mb-6">
                Unlike window AC units, mini-splits are permanent, efficient, and virtually silent. They&apos;re
                ideal for homes without existing ducts, room additions, renovations, or anywhere you want
                precise temperature control.
              </p>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h4 className="font-semibold">Year-Round Comfort</h4>
                    <p className="text-white/75 text-sm">Both heating and cooling in one system</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h4 className="font-semibold">Energy Efficient</h4>
                    <p className="text-white/75 text-sm">Inverter technology adjusts output for maximum efficiency</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h4 className="font-semibold">Flexible Installation</h4>
                    <p className="text-white/75 text-sm">Minimal wall penetration, no major construction required</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-white/5 rounded-xl p-8 border border-white/10">
              <h3 className="text-2xl font-bold mb-6">Perfect Applications</h3>
              <ul className="space-y-4">
                {[
                  "Room additions and sunrooms",
                  "Garages and workshops",
                  "Home offices and studios",
                  "Finished basements and attics",
                  "Homes without existing ductwork",
                  "Whole-home zoned comfort",
                  "Supplemental heating/cooling"
                ].map((app) => (
                  <li key={app} className="flex items-start gap-3 text-white/85">
                    <span className="text-blue-400 mt-1">→</span>
                    <span>{app}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* BENEFITS */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Why Choose Ductless?
          </h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            Mini-split systems offer unique advantages over traditional HVAC and window units.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              title: "Zone Control",
              Icon: Squares2X2Icon,
              desc: "Control temperature independently in each room. Stop wasting energy heating or cooling empty spaces. Perfect for families with different comfort preferences.",
              savings: "Save 20-40% on energy costs"
            },
            {
              title: "Whisper-Quiet Operation",
              Icon: SpeakerXMarkIcon,
              desc: "Indoor units operate as low as 19 decibels — quieter than a whisper. No loud compressor noise inside your home like window AC units.",
              savings: "19-32 dB sound levels"
            },
            {
              title: "Year-Round Comfort",
              Icon: FireIcon,
              desc: "Modern heat pumps provide efficient heating down to -13°F. One system handles both cooling in summer and heating in winter.",
              savings: "Heats efficiently to -13°F"
            },
            {
              title: "Easy Installation",
              Icon: BoltIcon,
              desc: "No major renovation required. Small refrigerant lines run through a 3-inch hole in the wall. Most installations completed in one day.",
              savings: "Installed in 1 day"
            },
            {
              title: "Superior Efficiency",
              Icon: CurrencyDollarIcon,
              desc: "Inverter-driven compressors adjust speed for precise comfort and maximum efficiency. Up to 26 SEER2 ratings available.",
              savings: "Up to 26 SEER2"
            },
            {
              title: "Clean Air Quality",
              Icon: CloudIcon,
              desc: "Multi-stage filtration captures dust, allergens, and odors. Some models include plasma filtration and dehumidification.",
              savings: "Cleaner indoor air"
            }
          ].map((benefit) => (
            <div key={benefit.title} className="glass rounded-xl2 p-8">
              <div className="flex justify-center mb-4">
                <benefit.Icon className="w-16 h-16 text-blue-400" aria-hidden="true" />
              </div>
              <h3 className="text-2xl font-semibold mb-4">{benefit.title}</h3>
              <p className="text-white/80 leading-relaxed mb-4">{benefit.desc}</p>
              <div className="pt-4 border-t border-white/10">
                <p className="text-blue-400 font-medium">{benefit.savings}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PREMIUM MINI-SPLIT BRANDS - Interactive Dropdowns */}
      <MiniSplitBrandsSection />

      {/* SINGLE-ZONE VS MULTI-ZONE */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-8 text-center">
            Single-Zone vs. Multi-Zone Systems
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white/5 rounded-xl p-8 border border-white/10">
              <h3 className="text-2xl font-bold mb-4">Single-Zone Systems</h3>
              <p className="text-white/80 mb-6">
                One outdoor unit connects to one indoor unit. Perfect for heating/cooling a single room
                or small space.
              </p>
              <h4 className="font-semibold mb-3">Best For:</h4>
              <ul className="space-y-2 mb-6">
                {[
                  "Room additions",
                  "Garage or workshop",
                  "Home office",
                  "Sunroom or enclosed porch",
                  "Master bedroom suite"
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-white/80">
                    <span className="text-blue-400 mt-1">→</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-4 border-t border-white/10">
                <p className="text-blue-400 font-semibold">Starting at $2,500 installed</p>
                <p className="text-white/60 text-sm mt-1">*Price varies by capacity and features</p>
              </div>
            </div>

            <div className="bg-white/5 rounded-xl p-8 border border-white/10">
              <h3 className="text-2xl font-bold mb-4">Multi-Zone Systems</h3>
              <p className="text-white/80 mb-6">
                One outdoor unit connects to up to 8 indoor units. Each zone has independent
                temperature control.
              </p>
              <h4 className="font-semibold mb-3">Best For:</h4>
              <ul className="space-y-2 mb-6">
                {[
                  "Whole-home comfort",
                  "Multiple room additions",
                  "Finished basement + bedrooms",
                  "Multi-level homes",
                  "Replacing old ductwork"
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2 text-white/80">
                    <span className="text-blue-400 mt-1">→</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-4 border-t border-white/10">
                <p className="text-blue-400 font-semibold">Starting at $5,500 installed</p>
                <p className="text-white/60 text-sm mt-1">*Price varies by number of zones and capacity</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Mini-Split FAQs
          </h2>
        </div>

        <div className="space-y-6 max-w-4xl mx-auto">
          {[
            {
              q: "How much does a mini-split system cost?",
              a: "Single-zone systems start around $2,500-$4,000 installed. Multi-zone systems range from $5,500-$15,000+ depending on the number of zones and capacity. We offer free in-home estimates with transparent pricing."
            },
            {
              q: "Can mini-splits really heat in Wisconsin winters?",
              a: "Yes! Modern cold-climate heat pumps (like Mitsubishi H2i) efficiently heat down to -13°F. They're designed specifically for northern climates and can be your primary heating source with proper sizing."
            },
            {
              q: "How long does installation take?",
              a: "Most single-zone installations are completed in one day (4-6 hours). Multi-zone systems may take 1-2 days depending on complexity. Minimal disruption to your home."
            },
            {
              q: "Are mini-splits more efficient than central air?",
              a: "Generally yes. Mini-splits don't lose energy through ductwork (20-30% loss in typical duct systems) and inverter technology adjusts output precisely. You also save by only conditioning occupied spaces."
            },
            {
              q: "What maintenance do mini-splits require?",
              a: "Clean or replace filters monthly, and schedule annual professional maintenance. We'll clean coils, check refrigerant levels, and ensure optimal performance. Much simpler than traditional HVAC systems."
            },
            {
              q: "Do mini-splits qualify for rebates?",
              a: "Yes! Wisconsin and Illinois offer substantial rebates for high-efficiency heat pumps through Focus on Energy and utility programs. We'll help you maximize available incentives."
            }
          ].map((faq) => (
            <div key={faq.q} className="glass rounded-xl2 p-6">
              <h3 className="text-xl font-semibold mb-3">{faq.q}</h3>
              <p className="text-white/80 leading-relaxed">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12 text-center bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border-blue-500/30">
          <div className="flex items-center justify-center gap-3 mb-4">
            <SparklesIcon className="w-10 h-10 text-blue-400" aria-hidden="true" />
            <h2 className="text-3xl md:text-4xl font-bold">
              Ready for Ductless Comfort?
            </h2>
          </div>
          <p className="text-xl text-white/90 mb-6 max-w-2xl mx-auto">
            Schedule a free in-home consultation. We&apos;ll assess your space, recommend the ideal
            system, and provide an upfront estimate with no pressure.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/schedule" className="btn btn-primary text-lg px-8 py-4">
              Schedule Free Consultation
            </Link>
            <a href="tel:+12625555555" className="btn btn-outline text-lg px-8 py-4 flex items-center gap-2">
              <PhoneIcon className="w-5 h-5" aria-hidden="true" />
              Call (262) 555-5555
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
