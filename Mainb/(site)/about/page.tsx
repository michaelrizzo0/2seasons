"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

function CertificationsSection() {
  const [isExpanded, setIsExpanded] = useState(false);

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
    <div className="glass rounded-xl2 p-8 md:p-12">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between hover:bg-white/5 transition rounded-lg p-4"
      >
        <div className="text-left">
          <h2 className="text-4xl font-bold mb-2">Our Certifications</h2>
          <p className="text-lg text-white/80 max-w-3xl">
            We maintain the highest industry certifications and manufacturer authorizations
            to ensure quality service for your home.
          </p>
        </div>
        <svg
          className={`w-8 h-8 text-white transition-transform flex-shrink-0 ml-4 ${
            isExpanded ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isExpanded && (
        <div className="mt-8 grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {certifications.map((cert) => (
            <div key={cert} className="flex items-center gap-3 p-4 bg-white/5 rounded-lg">
              <span className="text-blue-400 text-2xl">✓</span>
              <span className="text-white/90">{cert}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AboutPage() {
  return (
    <div className="space-y-20">
      {/* Hero Section */}
      <section className="relative rounded-xl2 overflow-hidden min-h-[400px] flex items-center">
        <div className="absolute inset-0">
          <Image
            src="/images/hero-tempstar.png"
            alt="2 Seasons team"
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/40" />

        <div className="relative z-10 px-6 md:px-12 py-24 max-w-4xl">
          <h1 className="text-5xl md:text-6xl font-bold text-white drop-shadow-2xl">
            About 2 Seasons
          </h1>
          <p className="mt-4 text-2xl text-white/90 drop-shadow-lg">
            Two generations of HVAC excellence serving Wisconsin & Illinois since 1999
          </p>
        </div>
      </section>

      {/* Our Story */}
      <section id="our-story" className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold mb-6">Our Story</h2>
              <div className="space-y-4 text-lg text-white/85 dark:text-white/85 leading-relaxed">
                <p>
                  Founded in 1999, 2 Seasons Heating & Cooling began with a simple mission: provide
                  honest, reliable HVAC service to families across Wisconsin and Northern Illinois.
                  What started as a small family business has grown into one of the region&apos;s most
                  trusted names in home comfort.
                </p>
                <p>
                  Today, we&apos;re proud to be a second-generation, family-owned company serving thousands
                  of satisfied customers. Our commitment to excellence earned us the prestigious
                  Tempstar® Elite Dealer status — a recognition held by less than 5% of dealers nationwide.
                </p>
                <p>
                  We&apos;re not just HVAC technicians; we&apos;re your neighbors. We live and work in this community,
                  and we treat every home like it&apos;s our own. That&apos;s the 2 Seasons difference.
                </p>
              </div>
            </div>
            <div className="relative rounded-xl2 overflow-hidden aspect-square border-2 border-white/10 dark:border-white/10 shadow-2xl bg-black/5 dark:bg-black/20">
              <Image
                src="/images/homemade1.PNG"
                alt="2 Seasons team at work"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
                style={{objectPosition: "center"}}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Business Information */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12">
          <h2 className="text-4xl font-bold mb-8 text-center">Business Information</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Address */}
            <div>
              <h3 className="text-xl font-semibold mb-3 text-blue-400 dark:text-blue-400">Our Location</h3>
              <address className="not-italic text-sm text-white/75 dark:text-white/75 leading-relaxed">
                104 N. Main Street<br />
                Walworth, WI 53184-9780
              </address>
            </div>

            {/* Hours */}
            <div>
              <h3 className="text-xl font-semibold mb-3 text-blue-400 dark:text-blue-400">Business Hours</h3>
              <div className="space-y-2 text-sm text-white/75 dark:text-white/75">
                <p><strong>Emergency Service:</strong><br />24/7 at no additional charge</p>
                <p><strong>Showroom:</strong><br />Mon–Sat, 8:00 AM – 4:00 PM</p>
              </div>
            </div>

            {/* Payment Types */}
            <div>
              <h3 className="text-xl font-semibold mb-3 text-blue-400 dark:text-blue-400">Payment Methods</h3>
              <ul className="space-y-1 text-sm text-white/75 dark:text-white/75">
                <li>✓ Cash</li>
                <li>✓ Check</li>
                <li>✓ All Major Credit Cards</li>
                <li>✓ Financing Available</li>
              </ul>
            </div>

            {/* Services */}
            <div>
              <h3 className="text-xl font-semibold mb-3 text-blue-400 dark:text-blue-400">Services</h3>
              <ul className="space-y-1 text-sm text-white/75 dark:text-white/75">
                <li>✓ Heating Installation & Repair</li>
                <li>✓ Air Conditioning Service</li>
                <li>✓ Mini-Split Systems</li>
                <li>✓ Furnace Service</li>
                <li>✓ Indoor Air Quality</li>
                <li>✓ Preventive Maintenance</li>
              </ul>
            </div>

            {/* Specialties */}
            <div>
              <h3 className="text-xl font-semibold mb-3 text-blue-400 dark:text-blue-400">Specialties</h3>
              <ul className="space-y-1 text-sm text-white/75 dark:text-white/75">
                <li>✓ Tempstar® Elite Dealer</li>
                <li>✓ Factory-Certified Technicians</li>
                <li>✓ Energy-Efficient Systems</li>
                <li>✓ Cold Climate Solutions</li>
                <li>✓ Smart Home Integration</li>
              </ul>
            </div>

            {/* Business Attributes */}
            <div>
              <h3 className="text-xl font-semibold mb-3 text-blue-400 dark:text-blue-400">Attributes</h3>
              <ul className="space-y-1 text-sm text-white/75 dark:text-white/75">
                <li>✓ Licensed, Bonded & Insured</li>
                <li>✓ Family & Locally Owned</li>
                <li>✓ Background-Checked Technicians</li>
                <li>✓ Drug-Free Workplace</li>
                <li>✓ BBB Accredited</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* What Makes Us Different */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            What Makes Us Different
          </h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            We&apos;re not your average HVAC company. Here&apos;s what sets us apart.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              title: "Tempstar® Elite Dealer",
              desc: "One of the select few dealers nationwide to achieve Elite status. This means advanced training, extended warranties, and priority support for our customers.",
              icon: "🏆"
            },
            {
              title: "Factory-Certified Technicians",
              desc: "Every technician undergoes rigorous factory training and certification. We stay current on the latest HVAC technology and techniques.",
              icon: "👷"
            },
            {
              title: "Family-Owned & Operated",
              desc: "Two generations of experience. We&apos;re invested in this community and committed to building long-term relationships with our customers.",
              icon: "👨‍👩‍👧‍👦"
            },
            {
              title: "100% Satisfaction Guaranteed",
              desc: "We don&apos;t leave until you&apos;re completely happy. Our work is backed by comprehensive warranties and our reputation for excellence.",
              icon: "💯"
            },
            {
              title: "Transparent Pricing",
              desc: "Upfront, honest estimates with no hidden fees. You&apos;ll know exactly what to expect before we start any work.",
              icon: "💰"
            },
            {
              title: "24/7 Emergency Service",
              desc: "Heating or cooling emergency? We&apos;re available around the clock to restore your comfort when you need it most.",
              icon: "🚨"
            }
          ].map((item) => (
            <div key={item.title} className="glass rounded-xl2 p-8">
              <div className="text-6xl mb-4">{item.icon}</div>
              <h3 className="text-2xl font-semibold mb-3">{item.title}</h3>
              <p className="text-white/75 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Certifications */}
      <section id="certifications" className="max-w-7xl mx-auto px-6 sm:px-8">
        <CertificationsSection />
      </section>

      {/* Service Area */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12 text-center">
          <h2 className="text-4xl font-bold mb-6">Serving Wisconsin & Northern Illinois</h2>
          <p className="text-xl text-white/80 mb-8 max-w-3xl mx-auto">
            We proudly serve communities across Southern Wisconsin and Northern Illinois,
            including Lake Geneva, Delavan, Elkhorn, Williams Bay, Fontana, and surrounding areas.
          </p>
          <div className="grid md:grid-cols-3 gap-6 text-left max-w-4xl mx-auto">
            <div>
              <h3 className="font-semibold text-lg mb-2 text-blue-400 dark:text-blue-400">Wisconsin</h3>
              <ul className="space-y-1 text-sm text-white/70 dark:text-white/70">
                <li>Lake Geneva</li>
                <li>Delavan</li>
                <li>Elkhorn</li>
                <li>Williams Bay</li>
                <li>Fontana</li>
                <li>East Troy</li>
                <li>Walworth</li>
                <li>Twin Lakes</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-2 text-blue-400 dark:text-blue-400">Northern Illinois</h3>
              <ul className="space-y-1 text-sm text-white/70 dark:text-white/70">
                <li>Richmond</li>
                <li>Spring Grove</li>
                <li>McHenry</li>
                <li>Crystal Lake</li>
                <li>Woodstock</li>
                <li>Harvard</li>
                <li>Marengo</li>
                <li>And more!</li>
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-lg mb-2 text-blue-400 dark:text-blue-400">Contact Us</h3>
              <p className="text-sm text-white/70 dark:text-white/70 mb-4">
                Not sure if we serve your area? Give us a call! We&apos;re always expanding our
                coverage to help more families stay comfortable.
              </p>
              <a href="tel:+12625555555" className="text-blue-400 hover:text-blue-300 font-medium">
                (262) 555-5555
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-5xl mx-auto px-6 sm:px-8 text-center pb-8">
        <div className="glass rounded-xl2 p-12">
          <h2 className="text-4xl font-bold mb-4">
            Experience the 2 Seasons Difference
          </h2>
          <p className="text-xl text-white/80 mb-8">
            Join thousands of satisfied customers who trust us for all their HVAC needs.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/schedule" className="btn btn-primary text-lg px-8 py-4">
              Schedule Service
            </Link>
            <a href="tel:+12625555555" className="btn btn-outline text-lg px-8 py-4">
              Call (262) 555-5555
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
