import { createContext, createElement, useContext, useEffect, useState } from 'react';
import { apiRequest } from './api.js';

const DEFAULT_CONTENT = {
  header: {
    brandName: 'The Heroes Faith Gospel Church Inc',
    brandSubtitle: 'Faith • Hope • Community',
    ctaLabel: 'Plan a Visit',
  },
  hero: {
    eyebrow: 'Sundays at 9:00 AM & 11:00 AM • 420 Harborview Ave',
    headline: 'A Place of Grace, Truth, and Everyday Renewal.',
    subheadline:
      'Welcome to The Heroes Faith Gospel Church Inc — a warm, Christ-centered community learning to love God deeply, care for our neighbors generously, and walk together in hope.',
    primaryCta: 'Plan Your Visit',
    secondaryCta: 'Explore Sermons',
    heroImage: '/images/sanctuary-hero.jpg',
    verseText: '“Come to me, all who labor and are heavy laden, and I will give you rest.”',
    verseRef: 'Matthew 11:28',
  },
  about: {
    pastorName: 'Pastor Daniel Whitfield',
    pastorTitle: 'Lead Pastor',
    pastorImage: '/images/pastor-portrait.jpg',
    welcomeHeading: 'You Are Welcome Here Just As You Are.',
    welcomeQuote:
      'Whether you have walked with Christ for decades or are stepping into a church for the very first time, there is a seat at the table for you.',
    storyBody:
      'Founded in 2008 by twelve families praying around a dining room table, The Heroes Faith Gospel Church Inc has grown into a multigenerational congregation serving families, students, and seniors across our city.',
    mission: 'To make the grace of Jesus tangible in every home, workplace, and neighborhood we touch.',
    vision: 'A thriving, reconciled community rooted in Scripture, prayer, and sacrificial service.',
  },
  ministries: {
    heading: 'Ministries & Life Together',
    subheading:
      'Faith grows best in circles, not just rows. Discover where you and your family can connect, grow, and serve.',
    items: [
      {
        title: 'Harbor Kids & Nursery',
        schedule: 'Sundays • 9:00 AM & 11:00 AM',
        description:
          'Safe, joyful, age-specific Bible storytelling, crafts, and music for infants through 5th grade.',
        image: '/images/community-worship.jpg',
      },
      {
        title: 'Anchored Youth',
        schedule: 'Sundays • 5:30 PM',
        description:
          'Middle and high school students building lasting friendships, asking honest questions, and serving our city.',
        image: '/images/community-worship.jpg',
      },
      {
        title: 'Community Care & Pantry',
        schedule: 'Saturdays • 8:30 AM – 12:00 PM',
        description:
          'Partnering with local schools and shelters to provide weekly fresh groceries, hot meals, and practical support.',
        image: '/images/outreach-fellowship.jpg',
      },
      {
        title: 'Home Groups & Prayer',
        schedule: 'Wednesdays • 7:00 PM',
        description:
          'Midweek neighborhood gatherings for Scripture discussion, shared meals, and praying for one another.',
        image: '/images/sanctuary-hero.jpg',
      },
    ],
  },
  contact: {
    address: '420 Harborview Avenue, Brookside, NY 10510',
    phone: '(555) 234-8910',
    email: 'hello@heroesfaithgospel.org',
    officeHours: 'Tuesday – Friday, 9:00 AM – 4:00 PM',
    sundayTimes: '9:00 AM (Traditional) & 11:00 AM (Contemporary)',
    midweekTimes: 'Wednesday 7:00 PM — Prayer & Bible Study',
  },
  seo: {
    siteName: 'The Heroes Faith Gospel Church Inc',
    siteTitle: 'The Heroes Faith Gospel Church Inc — Faith, Hope & Community',
    siteDescription:
      'Welcome to The Heroes Faith Gospel Church Inc. Join us Sundays at 9:00 AM and 11:00 AM for worship, biblical teaching, ministries for all ages, and community outreach.',
  },
  settings: {
    contactFormEnabled: true,
    disabledNotice: 'Our online form is temporarily paused. Please call the church office at (555) 234-8910.',
    defaultTheme: 'light',
    allowThemeToggle: true,
  },
};

const ContentContext = createContext({
  content: DEFAULT_CONTENT,
  loading: false,
  refreshContent: async () => {},
});

export function SiteContentProvider({ children }) {
  const [content, setContent] = useState(DEFAULT_CONTENT);
  const [loading, setLoading] = useState(true);

  const refreshContent = async () => {
    try {
      const res = await apiRequest('/api/content');
      if (res?.content) {
        setContent((prev) => ({ ...prev, ...res.content }));
      }
    } catch {
      // keep default dummy content if API is unavailable
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshContent();
  }, []);

  return createElement(
    ContentContext.Provider,
    { value: { content, loading, refreshContent } },
    children
  );
}

export function useSiteContent() {
  return useContext(ContentContext);
}
