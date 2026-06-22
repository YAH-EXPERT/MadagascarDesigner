import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SmartImage } from './SmartImage';

interface ImageSlideshowProps {
  images: string[];
  alt: string;
  className?: string;
}

export function ImageSlideshow({ images, alt, className }: ImageSlideshowProps) {
  // Shuffle images on mount
  const shuffledImages = useMemo(() => [...images].sort(() => Math.random() - 0.5), [images]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [intervalTime, setIntervalTime] = useState(3000);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % shuffledImages.length);
      // Randomize next interval between 3s and 6s
      setIntervalTime(Math.floor(Math.random() * 3000) + 3000);
    }, intervalTime);

    return () => clearInterval(interval);
  }, [shuffledImages.length, intervalTime]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <AnimatePresence mode="wait">
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.05 }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
          className="absolute inset-0"
        >
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            className="w-full h-full"
          >
            {shuffledImages[currentIndex].endsWith('.mp4') ? (
              <video
                src={shuffledImages[currentIndex]}
                autoPlay
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <SmartImage 
                id={`slideshow-${currentIndex}`}
                src={shuffledImages[currentIndex]} 
                alt={`${alt} - ${currentIndex + 1}`} 
                className="w-full h-full object-cover"
              />
            )}
          </motion.div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
