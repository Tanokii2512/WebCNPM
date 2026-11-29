import { useRef, useState, useEffect } from 'react'
import { motion, useInView, AnimatePresence } from 'framer-motion'

const products = [
  {
    id: 1,
    name: 'Toasted Rice Coffee',
    subtitle: 'Signature',
    price: 5.99,
    image: '/images/promo-1.jpg',
    accent: '#FF7B54',
    tags: ['Best Seller', 'New'],
    desc: 'Rich dark coffee topped with creamy milk and crunchy toasted rice.',
    rating: 4.9,
    reviews: 2341,
  },
  {
    id: 2,
    name: 'Matcha Coffee Duo',
    subtitle: 'Mùa Xanh',
    price: 6.49,
    image: '/images/promo-2.jpg',
    accent: '#10b981',
    tags: ['Popular', 'Matcha'],
    desc: 'A perfect blend of earthy matcha cream over dark roast coffee.',
    rating: 4.8,
    reviews: 1876,
  },
  {
    id: 3,
    name: 'Classic Milk Tea',
    subtitle: 'Mùa Trà Ngon',
    price: 5.49,
    image: '/images/menu-milk-tea.jpg',
    accent: '#d97706',
    tags: ['Classic'],
    desc: 'Traditional milk tea with assorted boba and jelly toppings.',
    rating: 4.9,
    reviews: 3209,
  },
  {
    id: 4,
    name: 'Tropical Fruit Tea',
    subtitle: 'Mùa Trái Chín',
    price: 6.99,
    image: '/images/menu-fruit-tea.jpg',
    accent: '#f59e0b',
    tags: ['Seasonal', 'Fresh'],
    desc: 'Refreshing fruit tea loaded with fresh mango, grape, and starfruit.',
    rating: 4.7,
    reviews: 984,
  },
  {
    id: 5,
    name: 'Watermelon Matcha',
    subtitle: 'Mùa Xanh',
    price: 6.49,
    image: '/images/menu-matcha.jpg',
    accent: '#ef4444',
    tags: ['Trending', 'Fruity'],
    desc: 'Fresh watermelon juice layered with premium matcha.',
    rating: 5.0,
    reviews: 1547,
  },
]

function StarRating({ rating }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(s => (
        <svg key={s} className={`w-3 h-3 ${s <= Math.round(rating) ? 'text-[var(--color-brand-primary)]' : 'text-gray-300'}`} viewBox="0 0 20 20" fill="currentColor">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  )
}

function ProductCard({ product, index, onAddToCart }) {
  const [added, setAdded] = useState(false)
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-50px' })

  const handleAdd = () => {
    setAdded(true)
    onAddToCart()
    setTimeout(() => setAdded(false), 1500)
  }

  return (
    <motion.div
      ref={ref}
      className="flat-card flex flex-col overflow-hidden cursor-pointer flex-shrink-0"
      style={{ minWidth: '300px', maxWidth: '320px' }}
      initial={{ opacity: 0, y: 50, scale: 0.95 }}
      animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
      transition={{ duration: 0.6, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Product Image */}
      <div className="h-48 overflow-hidden border-b-2 border-[var(--color-brand-dark)] relative bg-[#FFF8F0]">
        <img src={product.image} alt={product.name} className="w-full h-full object-cover object-center" />
        {/* Tags overlay */}
        <div className="absolute top-3 left-3 flex gap-2">
          {product.tags.map(tag => (
            <span
              key={tag}
              className="px-2 py-1 rounded-md text-[10px] font-black tracking-wider uppercase bg-white border-2 border-[var(--color-brand-dark)] text-[var(--color-brand-dark)] shadow-[2px_2px_0px_0px_var(--color-brand-dark)]"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Info */}
      <div className="p-5 flex flex-col flex-grow bg-white">
        <h3 className="text-xl font-black text-[var(--color-brand-dark)] mb-0.5">{product.name}</h3>
        <p className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: product.accent }}>
          {product.subtitle}
        </p>
        <p className="text-[var(--color-brand-dark)] font-medium opacity-80 text-xs leading-relaxed mb-4 line-clamp-2 flex-grow">{product.desc}</p>

        {/* Rating */}
        <div className="flex items-center gap-2 mb-4">
          <StarRating rating={product.rating} />
          <span className="text-[var(--color-brand-dark)] opacity-60 font-bold text-xs">({product.reviews.toLocaleString()})</span>
        </div>

        {/* Price + Add */}
        <div className="flex items-center justify-between mt-auto">
          <div>
            <span className="text-[var(--color-brand-dark)] opacity-60 font-bold text-xs">From</span>
            <div className="text-2xl font-black text-[var(--color-brand-dark)]">\${product.price}</div>
          </div>
          <motion.button
            onClick={handleAdd}
            className="flat-btn px-4 py-2 text-sm min-h-[44px] min-w-[100px]"
          >
            <AnimatePresence mode="wait">
              {added ? (
                <motion.span
                  key="added"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                  className="flex items-center justify-center gap-1"
                >
                  ✓ Added
                </motion.span>
              ) : (
                <motion.span
                  key="add"
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.5 }}
                >
                  + Add
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </motion.div>
  )
}

export default function BestsellersSection({ onAddToCart }) {
  const sectionRef = useRef(null)
  const scrollRef = useRef(null)
  const inView = useInView(sectionRef, { once: false, margin: '-100px' })
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [startX, setStartX] = useState(0)
  const [scrollLeft, setScrollLeft] = useState(0)

  const checkScroll = () => {
    const el = scrollRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 10)
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10)
  }

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.addEventListener('scroll', checkScroll, { passive: true })
    checkScroll()
    return () => el.removeEventListener('scroll', checkScroll)
  }, [])

  const scroll = (dir) => {
    const el = scrollRef.current
    if (!el) return
    el.scrollBy({ left: dir * 320, behavior: 'smooth' })
  }

  // Mouse drag scroll
  const onMouseDown = (e) => {
    setIsDragging(true)
    setStartX(e.pageX - scrollRef.current.offsetLeft)
    setScrollLeft(scrollRef.current.scrollLeft)
  }
  const onMouseMove = (e) => {
    if (!isDragging) return
    e.preventDefault()
    const x = e.pageX - scrollRef.current.offsetLeft
    const walk = (x - startX) * 1.5
    scrollRef.current.scrollLeft = scrollLeft - walk
  }
  const onMouseUp = () => setIsDragging(false)

  return (
    <section id="bestsellers" ref={sectionRef} className="py-20 md:py-32 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="text-center mb-12">
          <motion.div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border-2 border-[var(--color-brand-dark)] shadow-[2px_2px_0px_0px_var(--color-brand-dark)] mb-4"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={inView ? { opacity: 1, scale: 1 } : {}}
            transition={{ duration: 0.5 }}
          >
            <span className="text-[var(--color-brand-dark)] font-black text-xs tracking-widest uppercase">🔥 Most Loved</span>
          </motion.div>
          <motion.h2
            className="text-4xl sm:text-5xl lg:text-6xl font-black text-[var(--color-brand-dark)] mb-4 leading-tight"
            initial={{ opacity: 0, y: 30 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.1 }}
          >
            Our <span className="text-gradient">Bestsellers</span>
          </motion.h2>
          <motion.p
            className="text-[var(--color-brand-dark)] opacity-80 font-medium text-base sm:text-lg max-w-xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            Crafted with love, sipped with joy. Our top picks that keep customers coming back.
          </motion.p>
        </div>

        {/* Carousel with navigation */}
        <div className="relative">
          {/* Left arrow */}
          <AnimatePresence>
            {canScrollLeft && (
              <motion.button
                className="hidden sm:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-20 w-12 h-12 rounded-full bg-white border-2 border-[var(--color-brand-dark)] shadow-[3px_3px_0px_0px_var(--color-brand-dark)] items-center justify-center transition-transform hover:-translate-x-1"
                onClick={() => scroll(-1)}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                whileTap={{ scale: 0.9, boxShadow: '0px 0px 0px 0px var(--color-brand-dark)' }}
                aria-label="Scroll left"
              >
                <svg className="w-6 h-6 text-[var(--color-brand-dark)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </motion.button>
            )}
          </AnimatePresence>

          {/* Right arrow */}
          <AnimatePresence>
            {canScrollRight && (
              <motion.button
                className="hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-20 w-12 h-12 rounded-full bg-white border-2 border-[var(--color-brand-dark)] shadow-[3px_3px_0px_0px_var(--color-brand-dark)] items-center justify-center transition-transform hover:translate-x-1"
                onClick={() => scroll(1)}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                whileTap={{ scale: 0.9, boxShadow: '0px 0px 0px 0px var(--color-brand-dark)' }}
                aria-label="Scroll right"
              >
                <svg className="w-6 h-6 text-[var(--color-brand-dark)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </motion.button>
            )}
          </AnimatePresence>

          {/* Scrollable carousel */}
          <div
            ref={scrollRef}
            className={`flex gap-6 overflow-x-auto pb-8 pt-4 px-2 scrollbar-hide snap-x snap-mandatory ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
            onMouseDown={onMouseDown}
            onMouseMove={onMouseMove}
            onMouseUp={onMouseUp}
            onMouseLeave={onMouseUp}
          >
            {products.map((product, i) => (
              <div key={product.id} className="snap-start">
                <ProductCard product={product} index={i} onAddToCart={onAddToCart} />
              </div>
            ))}
          </div>

          {/* Scroll indicator dots */}
          <div className="flex justify-center gap-3 mt-2">
            {products.map((_, i) => (
              <button
                key={i}
                onClick={() => {
                  const el = scrollRef.current
                  if (el) el.scrollTo({ left: i * 324, behavior: 'smooth' })
                }}
                className="w-3 h-3 rounded-full transition-all duration-300 border-2 border-[var(--color-brand-dark)]"
                style={{ background: i === 0 ? 'var(--color-brand-primary)' : 'transparent' }}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
