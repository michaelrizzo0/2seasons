// src/app/(site)/humidifiers/page.tsx
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import {
  CheckCircleIcon,
  XCircleIcon,
  PhoneIcon,
  BeakerIcon,
  CloudIcon,
  FireIcon,
} from "@heroicons/react/24/outline";

/**
 * Humidifiers & Indoor Air Quality Page
 * - Comprehensive IAQ information
 * - Aprilaire authorized dealer
 * - Health benefits focus
 * - Rich content with winter comfort emphasis
 */

export const metadata: Metadata = {
  title: "Humidifiers & Indoor Air Quality | 2 Seasons Heating & Cooling",
  description:
    "Whole-home humidifier installation and indoor air quality solutions in Wisconsin and Illinois. Aprilaire authorized dealer. Combat dry winter air, improve health and comfort.",
};

export default function HumidifiersPage() {
  return (
    <div className="space-y-20">
      {/* HERO SECTION */}
      <section className="relative rounded-xl2 overflow-hidden min-h-[500px] flex items-center">
        <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-blue-500/10">
          <Image
            src="/images/homemade1.PNG"
            alt="Indoor air quality specialist"
            fill
            sizes="100vw"
            className="object-cover"
            priority
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/40" />

        <div className="relative z-10 px-6 md:px-12 py-24 max-w-4xl">
          <h1 className="text-5xl md:text-6xl font-bold text-white tracking-tight leading-tight drop-shadow-2xl">
            Indoor Air Quality
            <span className="block text-blue-400 mt-2">Breathe Easier at Home</span>
          </h1>
          <p className="mt-6 text-xl md:text-2xl text-white font-medium max-w-2xl drop-shadow-lg">
            Combat dry winter air with whole-home humidification. Reduce static, protect your home,
            and improve respiratory comfort for the whole family.
          </p>
          <div className="mt-8 space-y-3 text-white/90 text-lg drop-shadow">
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0" aria-hidden="true" />
              <span>Aprilaire Authorized Dealer</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0" aria-hidden="true" />
              <span>Automatic Humidity Control</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0" aria-hidden="true" />
              <span>Professional Installation & Service</span>
            </div>
          </div>
          <div className="mt-10 flex gap-4">
            <Link href="/schedule" className="btn btn-primary text-lg px-8 py-4">
              Get Free Assessment
            </Link>
            <a href="tel:+12625555555" className="btn btn-outline text-lg px-8 py-4 flex items-center gap-2">
              <PhoneIcon className="w-5 h-5" aria-hidden="true" />
              Call Now
            </a>
          </div>
        </div>
      </section>

      {/* WHY HUMIDIFICATION MATTERS */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-center">
            Why Humidity Matters in Winter
          </h2>
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <p className="text-lg text-white/85 leading-relaxed mb-4">
                Wisconsin and Illinois winters are brutally dry. When you heat your home, indoor humidity
                can drop below 15% — drier than the Sahara Desert. This causes uncomfortable symptoms
                and can damage your home.
              </p>
              <p className="text-lg text-white/85 leading-relaxed mb-6">
                The EPA recommends maintaining indoor humidity between 30-50% for optimal health and
                comfort. Whole-home humidifiers automatically maintain perfect humidity levels throughout
                your entire home.
              </p>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <XCircleIcon className="w-6 h-6 text-red-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h4 className="font-semibold">Without Proper Humidity</h4>
                    <p className="text-white/75 text-sm">Dry skin, bloody noses, static shocks, cracked wood</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircleIcon className="w-6 h-6 text-blue-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h4 className="font-semibold">With Proper Humidity</h4>
                    <p className="text-white/75 text-sm">Comfortable breathing, healthy skin, protected home, fewer illnesses</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-white/5 rounded-xl p-8 border border-white/10">
              <h3 className="text-2xl font-bold mb-6">Health & Comfort Benefits</h3>
              <ul className="space-y-4">
                {[
                  "Reduces respiratory irritation and sinus issues",
                  "Prevents dry, itchy skin and chapped lips",
                  "Eliminates static electricity",
                  "Helps you sleep better",
                  "Makes your home feel warmer (save on heating!)",
                  "Protects wood floors and furniture from cracking",
                  "Reduces airborne viruses and bacteria",
                  "Keeps houseplants healthy"
                ].map((benefit) => (
                  <li key={benefit} className="flex items-start gap-3 text-white/85">
                    <span className="text-blue-400 mt-1">→</span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* TYPES OF HUMIDIFIERS */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Whole-Home Humidifier Options
          </h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            We install professional-grade humidifiers that integrate with your existing HVAC system
            for automatic, maintenance-free humidity control.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              type: "Bypass Humidifiers",
              Icon: BeakerIcon,
              desc: "Most economical option. Uses furnace air to evaporate water from a pad. Works during heating cycles only. Perfect for smaller homes.",
              capacity: "Up to 3,000 sq ft",
              features: [
                "Low initial cost",
                "Simple installation",
                "Minimal maintenance",
                "Quiet operation"
              ],
              price: "Starting at $450"
            },
            {
              type: "Fan-Powered Humidifiers",
              Icon: CloudIcon,
              desc: "Built-in fan circulates more air across the water pad. Produces 50% more humidity than bypass models. Ideal for medium to large homes.",
              capacity: "Up to 4,000 sq ft",
              features: [
                "Higher output",
                "Independent operation",
                "Faster humidification",
                "Better coverage"
              ],
              price: "Starting at $650"
            },
            {
              type: "Steam Humidifiers",
              Icon: FireIcon,
              desc: "Premium option. Boils water to create pure steam. Works year-round (heating or cooling). Fastest, most precise humidity control available.",
              capacity: "Up to 6,500 sq ft",
              features: [
                "Maximum output",
                "Year-round operation",
                "Bacteria-free steam",
                "Precise digital control"
              ],
              price: "Starting at $1,200"
            }
          ].map((humidifier) => (
            <div key={humidifier.type} className="glass rounded-xl2 p-8">
              <div className="flex justify-center mb-4">
                <humidifier.Icon className="w-16 h-16 text-blue-400" aria-hidden="true" />
              </div>
              <h3 className="text-2xl font-semibold mb-2">{humidifier.type}</h3>
              <p className="text-blue-400 font-medium mb-4">{humidifier.capacity}</p>
              <p className="text-white/80 leading-relaxed mb-6">{humidifier.desc}</p>
              <ul className="space-y-2 mb-6">
                {humidifier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-white/75 text-sm">
                    <span className="text-blue-400 mt-1">→</span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-4 border-t border-white/10">
                <p className="text-blue-400 font-semibold">{humidifier.price}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* APRILAIRE SHOWCASE */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="glass rounded-xl2 p-8 md:p-12">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Aprilaire® Humidifiers
            </h2>
            <p className="text-xl text-white/80 max-w-3xl mx-auto">
              As an Aprilaire authorized dealer, we install America&apos;s most trusted whole-home
              humidification systems with industry-leading warranties.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {[
              {
                model: "Aprilaire 700",
                type: "Fan-Powered",
                output: "18 gallons/day",
                coverage: "Up to 4,200 sq ft",
                features: [
                  "Built-in fan for consistent output",
                  "Automatic digital control",
                  "Works with any HVAC system",
                  "5-year warranty",
                  "Energy Star certified"
                ],
                note: "Most popular model for Wisconsin homes"
              },
              {
                model: "Aprilaire 800",
                type: "Steam Humidifier",
                output: "34.6 gallons/day",
                coverage: "Up to 6,200 sq ft",
                features: [
                  "Pure steam humidification",
                  "Year-round operation",
                  "Independent of furnace",
                  "5-year warranty",
                  "Cleanest humidity available"
                ],
                note: "Premium choice for maximum comfort"
              },
              {
                model: "Aprilaire 600",
                type: "Bypass",
                output: "12 gallons/day",
                coverage: "Up to 3,000 sq ft",
                features: [
                  "Economical whole-home solution",
                  "Simple, reliable operation",
                  "Works with forced-air heating",
                  "5-year warranty",
                  "Low maintenance"
                ],
                note: "Best value for smaller homes"
              },
              {
                model: "Aprilaire 500",
                type: "Bypass Compact",
                output: "12 gallons/day",
                coverage: "Up to 3,000 sq ft",
                features: [
                  "Space-saving design",
                  "Easy installation",
                  "Quiet operation",
                  "5-year warranty",
                  "Perfect for tight spaces"
                ],
                note: "Ideal for furnace closets"
              }
            ].map((model) => (
              <div key={model.model} className="bg-white/5 rounded-xl p-6 border border-white/10">
                <div className="mb-4">
                  <h3 className="text-2xl font-bold mb-1">{model.model}</h3>
                  <p className="text-white/70 text-sm mb-2">{model.type}</p>
                  <div className="flex gap-4 mb-3">
                    <p className="text-blue-400 font-semibold">{model.output}</p>
                    <p className="text-blue-400 font-semibold">{model.coverage}</p>
                  </div>
                </div>
                <ul className="space-y-2 mb-4">
                  {model.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-white/80 text-sm">
                      <CheckCircleIcon className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <div className="pt-4 border-t border-white/10">
                  <p className="text-white/70 italic text-sm">{model.note}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <p className="text-white/75 mb-6">
              Not sure which humidifier is right for your home? We&apos;ll evaluate your home size,
              HVAC system, and comfort needs to recommend the perfect solution.
            </p>
            <Link href="/schedule" className="btn btn-primary text-lg px-8 py-4">
              Schedule Free Home Assessment
            </Link>
          </div>
        </div>
      </section>

      {/* OTHER IAQ SOLUTIONS */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Complete Indoor Air Quality Solutions
          </h2>
          <p className="text-xl text-white/80 max-w-3xl mx-auto">
            Humidifiers are just one part of healthy indoor air. We offer comprehensive IAQ solutions
            to address all air quality concerns.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              solution: "Air Purifiers",
              desc: "Whole-home HEPA filtration captures 99.97% of airborne particles including viruses, bacteria, allergens, and mold spores.",
              benefit: "Cleaner, healthier air"
            },
            {
              solution: "UV Lights",
              desc: "Germicidal UV-C lights installed in your ductwork kill bacteria, viruses, and mold 24/7 without chemicals.",
              benefit: "Eliminate airborne pathogens"
            },
            {
              solution: "Ventilators",
              desc: "Energy recovery ventilators (ERV) bring fresh outdoor air into your home while exhausting stale indoor air.",
              benefit: "Fresh air exchange"
            },
            {
              solution: "Dehumidifiers",
              desc: "Whole-home dehumidification for basements and summer humidity control. Prevent mold and musty odors.",
              benefit: "Control excess moisture"
            }
          ].map((item) => (
            <div key={item.solution} className="glass rounded-xl2 p-6">
              <h3 className="text-xl font-semibold mb-3">{item.solution}</h3>
              <p className="text-white/80 leading-relaxed mb-4 text-sm">{item.desc}</p>
              <div className="pt-4 border-t border-white/10">
                <p className="text-blue-400 font-medium text-sm">{item.benefit}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQs */}
      <section className="max-w-7xl mx-auto px-6 sm:px-8">
        <div className="text-center mb-12">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            Humidifier FAQs
          </h2>
        </div>

        <div className="space-y-6 max-w-4xl mx-auto">
          {[
            {
              q: "How much does a whole-home humidifier cost?",
              a: "Installation costs range from $450-$1,500 depending on the type and complexity. Bypass models start around $450, fan-powered models around $650, and steam humidifiers around $1,200. We provide free estimates with transparent pricing."
            },
            {
              q: "What&apos;s the ideal humidity level for my home?",
              a: "The EPA recommends 30-50% relative humidity. In winter, we typically set humidifiers to 35-40% to balance comfort with condensation prevention. Our digital controls automatically adjust based on outdoor temperature."
            },
            {
              q: "How much maintenance do whole-home humidifiers require?",
              a: "Minimal maintenance. Replace the water pad once per year (typically during annual furnace service). Steam models require occasional cleaning. We handle all maintenance during our annual HVAC tune-ups."
            },
            {
              q: "Will a humidifier increase my energy bills?",
              a: "Actually, proper humidity makes your home feel warmer at lower temperatures, potentially saving 3-4% on heating costs. The humidifier itself uses minimal electricity (bypass/fan models use <$20/year)."
            },
            {
              q: "Can I install a humidifier with any HVAC system?",
              a: "Yes! Whole-home humidifiers work with forced-air furnaces, heat pumps, and even some boiler systems. Our technicians will evaluate your specific setup and recommend the best solution."
            },
            {
              q: "Is a whole-home humidifier better than portable units?",
              a: "Absolutely. Portable units only humidify one room, require constant refilling, and can promote mold growth if not maintained. Whole-home systems automatically maintain perfect humidity throughout your entire home with minimal maintenance."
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
            <CloudIcon className="w-10 h-10 text-blue-400" aria-hidden="true" />
            <h2 className="text-3xl md:text-4xl font-bold">
              Ready for Better Indoor Air?
            </h2>
          </div>
          <p className="text-xl text-white/90 mb-6 max-w-2xl mx-auto">
            Schedule a free indoor air quality assessment. We&apos;ll test your humidity levels,
            identify air quality issues, and recommend the perfect solutions for your home.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/schedule" className="btn btn-primary text-lg px-8 py-4">
              Schedule Free Assessment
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
