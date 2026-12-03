// Wording for the information pages.
export type InfoPage = { slug: string; title: string; intro: string; sections: { heading: string; body: string[] }[] };

export const INFO_PAGES: InfoPage[] = [
  {
    slug: 'about',
    title: 'About Us',
    intro: 'Success Luxury Hair brings you premium wigs, closures and frontals, along with salon services for installation, revamping and styling.',
    sections: [
      { heading: 'Our promise', body: [
        'Every piece is chosen for quality and natural movement, and every product is described honestly, including its length, texture and care.',
        'Whether you are looking for a quick refresh or a full new look, we are here to help you find the style that suits you.',
      ] },
    ],
  },
  {
    slug: 'contact',
    title: 'Contact Us',
    intro: 'The fastest way to reach us is WhatsApp.',
    sections: [
      { heading: 'WhatsApp', body: ['08107320860 (tap the green button in the corner of any page)'] },
      { heading: 'Social media', body: ['Instagram: @successluxury_hairs1', "TikTok: success luxury Hair's"] },
      { heading: 'Business hours', body: ['Monday to Saturday, 9:00 AM to 5:00 PM.', 'We reply to messages during these hours.'] },
    ],
  },
  {
    slug: 'faq',
    title: 'Frequently Asked Questions',
    intro: 'Quick answers to common questions. Contact us on WhatsApp if your question is not here.',
    sections: [
      { heading: 'How do I pay?', body: ['You pay by bank or mobile transfer. We confirm your order once we see the transfer.'] },
      { heading: 'How do I book a salon session?', body: ['Go to Book, choose your service, pick a date and time, and send the booking details on WhatsApp.'] },
      { heading: 'Do you deliver outside Lagos?', body: ['Yes. Orders to other states are sent by courier. Delivery fees are shown at checkout.'] },
      { heading: 'Can I track my order?', body: ['Yes. Use the Track page with the order number from your confirmation message and the email you used to order.'] },
    ],
  },
  {
    slug: 'shipping',
    title: 'Shipping and Delivery',
    intro: 'How we deliver your order across Nigeria.',
    sections: [
      { heading: 'Delivery options', body: ['Pickup: free.', 'Standard delivery: varies depending on your location.', 'Express delivery: varies depending on your location.'] },
      { heading: 'Delivery areas', body: ['We deliver across Nigeria. Lagos orders are usually delivered within the same week. Orders to other states are sent by courier.'] },
      { heading: 'Delays', body: ['Delivery fees are shown at checkout before you pay. If your order is delayed, we will contact you on the phone number you gave us.'] },
    ],
  },
  {
    slug: 'returns',
    title: 'Returns and Exchanges',
    intro: 'What to do if something is not right with your order.',
    sections: [
      { heading: 'Damaged or incorrect items', body: ['If your item arrives damaged or incorrect, contact us on WhatsApp within 5 days of delivery, with your order number and photos of the item. We will arrange a replacement or refund.'] },
      { heading: 'Exchanges', body: ['Hair must be unused and in its original packaging for exchanges, unless it arrived damaged or incorrect.'] },
      { heading: 'Refunds', body: ['Refunds are paid by bank transfer within 5 working days.'] },
    ],
  },
  {
    slug: 'privacy',
    title: 'Privacy Policy',
    intro: 'How we handle your personal information.',
    sections: [
      { heading: 'What we collect', body: ['We collect your name, phone number, email address and delivery address so we can process your orders and bookings, arrange delivery, and contact you about them. We do not sell your information.'] },
      { heading: 'Your choices', body: ['You can ask us to change or delete your details at any time by contacting us on WhatsApp.'] },
    ],
  },
  {
    slug: 'terms',
    title: 'Terms of Service',
    intro: 'The terms for using this website and buying from Success Luxury Hair.',
    sections: [
      { heading: 'Orders', body: ['An order is confirmed once we receive your payment. Prices are in naira and are shown before you pay. Product photos are for illustration, and colour or length may vary slightly.'] },
      { heading: 'Bookings', body: ['A booking is held once we confirm your payment.'] },
    ],
  },
];
