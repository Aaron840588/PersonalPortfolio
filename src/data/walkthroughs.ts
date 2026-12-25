import type { Walkthrough } from "@/types/portfolio"

/**
 * One sample record followed through each system, then close-ups of the screens.
 *
 * The H+H Hub figures come from running this exact batch through the public
 * demo's own API: forecast, complete the plan, deliver, record sales, settle.
 * The Pet-Care CRM figures are the demo's seeded bookings.
 */
export const walkthroughs = {
  "hh-hub": {
    title: "One batch, from recipe to payment",
    intro: "Twenty jars of basil pesto, followed through the system. The figures come from running this batch through the demo’s own rules, and every record is fictional.",
    stations: [
      {
        name: "Recipe",
        label: "One 180 g jar",
        rows: [["Basil", "100 g"], ["Olive oil", "70 g"], ["Jar and label", "1"], ["Food cost", "₱79", "Owner only"]],
        text: "Recipes can contain other recipes. Costs add up through every level, and a recipe that ends up containing itself is caught.",
      },
      {
        name: "Plan",
        label: "Make 20 jars",
        rows: [["Basil", "2,000 g"], ["Olive oil", "1,400 g"], ["Jars", "20"], ["Labels", "20"]],
        text: "A production target becomes a scaled recipe sheet and an ingredient shopping checklist.",
      },
      {
        name: "Stock",
        label: "Batch completed",
        rows: [["Basil", "20,000 → 18,000 g"], ["Jars", "200 → 180"], ["Pesto", "60 → 80"]],
        text: "Finishing the batch uses up the ingredients that expire first, and an audit ledger records each change.",
      },
      {
        name: "Deliver",
        label: "Sample cafe",
        rows: [["Sent", "20 jars"], ["Price each", "₱216"], ["Pesto", "80 → 60"]],
        text: "Goods leave through consignment deliveries, wholesale orders with discount tiers, or market events.",
      },
      {
        name: "Settle",
        label: "Sample cafe",
        rows: [["Sold", "18 jars"], ["Pulled out", "2 jars"], ["Paid", "₱3,888"]],
        text: "The partner pays for what sold. Market events are reconciled in the same way.",
      },
    ],
    also: "The app also has cleaning checklists, maintenance status, dashboards for each role, and administrative settings.",
    stops: [
      {
        media: 0,
        area: [.19, .532, .805, .28],
        close: [.19, .532, .4, .28],
        title: "The week in four numbers",
        text: "Net sales, food cost, contribution profit, and the money still to collect.",
      },
      {
        media: 0,
        area: [.21, .36, .465, .09],
        title: "It says when it’s estimating",
        text: "The label opens a list of the gaps, such as labor costed at the standard rate because no approved hours were recorded.",
      },
      {
        media: 1,
        area: [.195, .5, .53, .5],
        close: [.195, .5, .33, .5],
        title: "Every delivery is its own batch",
        text: "Each one has a code, a quantity, and an expiry date, so the oldest stock can be used first.",
      },
      {
        media: 2,
        area: [.505, .64, .45, .355],
        title: "Out on consignment, not paid yet",
        text: "One shipment to a sample grocery, with its delivery number, the value sent, and the date it should be settled.",
      },
    ],
  },
  "pet-care-crm": {
    title: "One visit, from client to earnings",
    intro: "Two pets and one morning visit, followed through the system. These are the demo’s own sample records, and every name is fictional.",
    stations: [
      {
        name: "Client",
        label: "Demo Client A",
        rows: [["Buster", "Dog"], ["Luna", "Cat"]],
        text: "Client and pet profiles hold care notes, medications, and key status.",
      },
      {
        name: "Booking",
        label: "Basic Visit",
        rows: [["Time", "10:00 AM"], ["Charge", "₱200"]],
        text: "Visits can run for one day or several, with services, charges, discounts, and calendar export.",
      },
      {
        name: "Keys",
        label: "Key tracker",
        rows: [["Demo Client A", "Received"], ["John Doe", "Pending"]],
        text: "Each house key is marked as pending, received, returned, or not needed.",
      },
      {
        name: "Report",
        label: "Visit report card",
        rows: [["Records", "Tasks, condition, mood"], ["Sent as", "Image"]],
        text: "After the visit, the operator ticks off tasks, adds notes and photos, and shares the card.",
      },
      {
        name: "Invoice",
        label: "Basic Visit",
        rows: [["Total", "₱200"], ["Paid", "₱0"], ["Balance", "₱200"]],
        text: "Bookings and errands fill in the invoice. It then tracks payments, tips, and the balance.",
      },
      {
        name: "Earnings",
        label: "Per client",
        rows: [["Demo Client A", "₱200"], ["John Doe", "₱250"]],
        text: "Earnings are summarized by month or by client.",
      },
    ],
    stops: [
      {
        media: 0,
        area: [.2, .345, .78, .15],
        close: [.585, .345, .395, .15],
        title: "What needs attention today",
        text: "Unpaid balances and keys still to collect sit beside the bookings.",
      },
      {
        media: 0,
        area: [.2, .51, .78, .225],
        close: [.2, .51, .46, .225],
        title: "The next visit, ready to go",
        text: "Time, service, pets, and care notes in one card, with the report and the invoice one tap away.",
      },
      {
        media: 1,
        area: [.2, .21, .26, .455],
        title: "Everything about a client together",
        text: "Pets, bookings and their value, and key status on one card.",
      },
      {
        media: 2,
        area: [.07, .28, .86, .2],
        title: "The invoice fills itself in",
        text: "Pick a booking on a phone and its details drop into the invoice.",
      },
    ],
  },
} as const satisfies Record<string, Walkthrough>
