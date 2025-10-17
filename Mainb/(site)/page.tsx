// src/app/(site)/page.tsx
"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

/**
 * Home Page - Enhanced Version
 * - Fixed hero text contrast with dark semi-transparent overlay
 * - Proper image sizing and aspect ratios
 * - Consistent button styling throughout
 * - Rich content and better descriptions
 * - Single prominent CTA to avoid confusion
 */

export default function HomePage() {
  const [showCertifications, setShowCertifications] = useState(false);

  const certifications = [
    "Tempstar® Elite Dealer",
    "BBB Accredited Business",
    "EPA Certified",
    "NATE Certified",
    "Navien Authorized Dealer",
    "Aprilaire Authorized Dealer",
    "Fully Licensed & Insured",
    "Bonded & Liability Coverage"
  ];
  return (
    <div className="space-y-20">
      {/* HERO SECTION - Enhanced */}
      <section className="relative rounded-xl2 overflow-hidden min-h-[600px] flex items-center">
        {/* Background image with proper sizing */}
        <div className="absolute inset-0">
          <Image
            src="/images/homemade1.PNG"
            alt="2 Seasons Heating & Cooling technicians and Tempstar Elite Dealer badge"
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
        </div>

        {/* Enhanced gradient overlay for better text contrast */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/40" />

        {/* Content with improved text shadow for readability */}
        <div className="relative z-10 px-6 md:px-12 py-24 md:py-32 max-w-4xl">
          <h1 className="text-5xl md:text-7xl font-bold text-white tracking-tight leading-tight drop-shadow-2xl">
            Elite Tempstar Dealer
            <span className="block text-blue-400 mt-2">Built for Quality, Backed by Trust</span>
          </h1>
          <p className="mt-6 text-xl md:text-2xl text-white font-medium max-w-2xl drop-shadow-lg">
            As the region&apos;s only <strong className="text-blue-300">Tempstar® Elite Dealer</strong>, we deliver
            expert heating and cooling service backed by 25+ years of trusted excellence.
          </p>
          <div className="mt-8 space-y-3 text-gray-900 dark:text-white/90 text-lg drop-shadow">
            <div className="flex items-center gap-2">
              <span className="text-blue-400 text-xl">✓</span>
              <span>24/7 Emergency Service Available</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-blue-400 text-xl">✓</span>
              <span>Factory-Certified Technicians</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-blue-400 text-xl">✓</span>
              <span>Lifetime Warranty on Select Systems</span>
            </div>
          </div>

          {/* Single prominent CTA */}
          <div className="mt-10">
            <Link href="/schedule" className="btn btn-primary text-lg px-8 py-4">
              Schedule Service Today
            </Link>
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US SECTION - New */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Why 2 Seasons?
          </h2>
          <div className="flex justify-center mt-4">
            <p className="text-xl text-gray-800 dark:text-white/80 max-w-3xl text-center">
              We&apos;re not just another HVAC company. We&apos;re your neighbors, dedicated to keeping
              your family comfortable year-round with honest service and superior expertise.
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              icon: "🏆",
              title: "Tempstar® Elite Status",
              desc: "Only Elite Dealers meet Tempstar's highest standards for training, customer satisfaction, and product knowledge. We're among the top 5% nationwide."
            },
            {
              icon: "👨‍👩‍👧‍👦",
              title: "Family-Owned Since 1999",
              desc: "Three generations of HVAC expertise serving Wisconsin and Northern Illinois. We treat your home like our own because we're part of this community."
            },
            {
              icon: "💯",
              title: "100% Satisfaction Guaranteed",
              desc: "We don't leave until you're completely satisfied. Our technicians are background-checked, drug-tested, and committed to excellence on every call."
            }
          ].map((item) => (
            <div key={item.title} className="glass rounded-xl2 p-8 text-center">
              <div className="text-6xl mb-4">{item.icon}</div>
              <h3 className="text-2xl font-semibold mb-3">{item.title}</h3>
              <p className="text-gray-700 dark:text-white/75 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TEMPSTAR ELITE DEALER SECTION - Enhanced */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12 grid md:grid-cols-2 gap-12 items-center">
          <div className="flex justify-center md:justify-start">
            <div className="relative w-full max-w-lg aspect-square rounded-xl2 overflow-hidden">
              <Image
                src="/images/homemade2.WEBP"
                alt="Tempstar Elite Dealer badge"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-contain"
              />
            </div>
          </div>
          <div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              What Makes Elite Dealers Different?
            </h2>
            <p className="text-lg text-gray-800 dark:text-white/85 leading-relaxed mb-6">
              Tempstar® doesn&apos;t hand out Elite Dealer status lightly. We&apos;ve earned it through
              years of proven excellence in installation, service, and customer care. When you
              choose 2 Seasons, you&apos;re getting:
            </p>
            <div className="space-y-4">
              <div className="flex gap-3">
                <span className="text-blue-400 text-2xl flex-shrink-0">→</span>
                <div>
                  <h4 className="font-semibold text-lg mb-1">Advanced Product Training</h4>
                  <p className="text-gray-700 dark:text-white/75">Exclusive access to Tempstar&apos;s Ion™ System technology,
                  QuietComfort® variable-speed systems, and Performance Series equipment</p>
                </div>
              </div>
              <div className="flex gap-3">
                <span className="text-blue-400 text-2xl flex-shrink-0">→</span>
                <div>
                  <h4 className="font-semibold text-lg mb-1">Extended Warranties</h4>
                  <p className="text-gray-700 dark:text-white/75">Up to 10-year parts warranty and lifetime heat exchanger
                  warranty on qualifying systems</p>
                </div>
              </div>
              <div className="flex gap-3">
                <span className="text-blue-400 text-2xl flex-shrink-0">→</span>
                <div>
                  <h4 className="font-semibold text-lg mb-1">Priority Support</h4>
                  <p className="text-gray-700 dark:text-white/75">Direct line to Tempstar technical support for faster
                  diagnostics and part sourcing</p>
                </div>
              </div>
            </div>
            <div className="mt-8">
              <button
                onClick={() => setShowCertifications(!showCertifications)}
                className="btn btn-outline flex items-center gap-2"
              >
                <span>View Our Certifications</span>
                <svg
                  className={`w-4 h-4 transition-transform ${
                    showCertifications ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Certifications Dropdown */}
        {showCertifications && (
          <div className="mt-8 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="p-6 bg-white/5 rounded-xl border border-white/10">
              <h3 className="text-xl font-semibold mb-4 text-blue-400">Our Certifications & Accreditations</h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                {certifications.map((cert) => (
                  <div key={cert} className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                    <span className="text-blue-400 text-xl">✓</span>
                    <span className="text-gray-900 dark:text-white/90 text-sm">{cert}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* CORE SERVICES - Enhanced */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Complete HVAC Solutions
          </h2>
          <p className="text-xl text-gray-800 dark:text-white/80 max-w-3xl mx-auto">
            From emergency repairs to new installations, we handle all your heating and
            cooling needs with expertise and care.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Heating Systems",
              desc: "Expert furnace repair, maintenance, and installation. Gas, electric, or heat pump systems. Emergency service available 24/7 for cold Wisconsin winters.",
              href: "/heating",
              icon: "🔥"
            },
            {
              title: "Air Conditioning",
              desc: "Complete AC service from diagnostics to replacement. We service all major brands and specialize in high-efficiency Tempstar systems.",
              href: "/cooling",
              icon: "❄️"
            },
            {
              title: "Ductless Mini-Splits",
              desc: "Quiet, efficient zone control for any space. Perfect for additions, garages, or whole-home comfort. Mitsubishi and Daikin certified.",
              href: "/mini-splits",
              icon: "🌡️"
            },
            {
              title: "Indoor Air Quality",
              desc: "Whole-home humidifiers, air purifiers, and ventilation systems. Aprilaire authorized dealer for premium air quality solutions.",
              href: "/humidifiers",
              icon: "💨"
            },
          ].map((service) => (
            <Link
              key={service.title}
              href={service.href}
              className="group glass rounded-xl2 p-6 transition-all hover:scale-[1.02] hover:border-white/30 hover:shadow-xl"
            >
              <div className="text-5xl mb-4">{service.icon}</div>
              <h3 className="text-xl font-semibold mb-3">{service.title}</h3>
              <p className="text-gray-700 dark:text-white/75 leading-relaxed mb-4">{service.desc}</p>
              <div className="text-blue-400 font-medium group-hover:underline flex items-center gap-2">
                <span>Explore {service.title}</span>
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* EMERGENCY SERVICE CALLOUT */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12 text-center bg-gradient-to-r from-red-500/10 to-blue-500/10 border-red-500/30">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            <span className="text-red-400">🚨</span> Need Emergency Service?
          </h2>
          <p className="text-xl text-gray-900 dark:text-white/90 mb-6 max-w-2xl mx-auto">
            Furnace out in the middle of winter? AC down during a heat wave?
            We&apos;re available 24/7 for emergency HVAC repairs.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <a href="tel:+12625555555" className="btn btn-primary text-lg px-8 py-4">
              📞 Call (262) 555-5555
            </a>
            <Link href="/schedule" className="btn btn-outline text-lg px-8 py-4">
              Schedule Online
            </Link>
          </div>
        </div>
      </section>

      {/* TRUST & COMMUNITY SECTION - Enhanced */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Your Neighbors. Your Comfort Experts.
            </h2>
            <p className="text-lg text-gray-800 dark:text-white/85 leading-relaxed mb-6">
              Since 1999, 2 Seasons Heating & Cooling has been the trusted name for HVAC
              service across Southern Wisconsin and Northern Illinois. We&apos;re not a national
              chain or call center — we&apos;re a local, family-owned business that lives and
              works in this community.
            </p>
            <div className="space-y-4 mb-8">
              <div className="flex items-start gap-3">
                <span className="text-blue-400 text-2xl">✓</span>
                <div>
                  <h4 className="font-semibold">Factory-Certified Technicians</h4>
                  <p className="text-gray-700 dark:text-white/75">Ongoing training on the latest HVAC technology and techniques</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-blue-400 text-2xl">✓</span>
                <div>
                  <h4 className="font-semibold">Transparent Pricing</h4>
                  <p className="text-gray-700 dark:text-white/75">Upfront estimates with no hidden fees or surprise charges</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-blue-400 text-2xl">✓</span>
                <div>
                  <h4 className="font-semibold">Same-Day Service Available</h4>
                  <p className="text-gray-700 dark:text-white/75">Most repairs completed in a single visit</p>
                </div>
              </div>
            </div>
            <div className="flex gap-4">
              <Link href="/about#our-story" className="btn btn-outline">
                Our Story
              </Link>
              <Link href="/schedule" className="btn btn-primary">
                Get Started
              </Link>
            </div>
          </div>
          <div className="relative rounded-xl2 overflow-hidden bg-gradient-to-br from-white/5 to-blue-500/10">
            <Image
              src="/images/hero-tempstar.png"
              alt="Technicians installing HVAC system"
              width={800}
              height={600}
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-contain w-full h-auto"
            />
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="max-w-5xl mx-auto px-6 sm:px-8 text-center pb-8">
        <div className="glass rounded-xl2 p-12">
          <h2 className="text-4xl font-bold mb-4">
            Ready for Better Home Comfort?
          </h2>
          <div className="flex justify-center mt-4">
            <p className="text-xl text-gray-800 dark:text-white/80 mb-8 max-w-2xl text-center">
              Join thousands of satisfied customers who trust 2 Seasons for all their heating and cooling needs.
            </p>
          </div>
          <Link href="/schedule" className="btn btn-primary text-lg px-10 py-4">
            Schedule Your Service
          </Link>
        </div>
      </section>
    </div>
  );
}
