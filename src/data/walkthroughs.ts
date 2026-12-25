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
    also: "The app also has cleaning checklists, maintenance status, a daily stall tally, dashboards for each role, and administrative settings.",
    stops: [
      {
        media: 0,
        area: [.2, .5, .792, .262],
        close: [.2, .5, .395, .262],
        title: "The week in four numbers",
        text: "Net sales, food cost, contribution profit, and the money still to collect.",
      },
      {
        media: 0,
        area: [.485, .37, .507, .095],
        close: [.745, .37, .247, .095],
        title: "It says when it’s estimating",
        text: "The label opens a list of the gaps, such as labor costed at the standard rate because no approved hours were recorded.",
      },
      {
        media: 1,
        area: [.198, .495, .522, .505],
        close: [.198, .495, .33, .505],
        title: "Every delivery is its own batch",
        text: "Each one has a code, a quantity, and an expiry date, so the oldest stock can be used first.",
      },
      {
        media: 2,
        area: [.507, .459, .441, .345],
        title: "Out on consignment, not paid yet",
        text: "One shipment to a sample grocery, with its delivery number, the value sent, and the date it should be settled.",
      },
      {
        media: 3,
        area: [.24, .59, .715, .41],
        close: [.47, .59, .365, .41],
        title: "Nothing goes in the books unreviewed",
        text: "The owner approves each sale and expense, or marks it for correction, before the month is closed.",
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
        text: "A client’s pasted reply can fill in the request. Each day can have its own service and times.",
      },
      {
        name: "Keys",
        label: "Key tracker",
        rows: [["Demo Client A", "With you"], ["John Doe", "To pick up"]],
        text: "Each house key is either still to pick up, with the sitter, or returned, with the date it changed hands.",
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
        text: "Bookings and errands fill in the invoice. If the booking changes later, the app asks for a check.",
      },
      {
        name: "Earnings",
        label: "Top clients, invoiced",
        rows: [["Sarah Smith", "₱1,750"], ["Demo Client A", "₱200"]],
        text: "Earnings are summarized by month and by client, with a year in review to save as a picture.",
      },
    ],
    stops: [
      {
        media: 0,
        area: [.206, .475, .768, .525],
        close: [.206, .685, .37, .315],
        title: "The week, client by client",
        text: "How many visits each client has on each day. A star marks a booking that still needs a yes.",
      },
      {
        media: 1,
        area: [.206, .15, .386, .41],
        title: "The next visit, ready to go",
        text: "Time, pets, and care notes on one card, with the map, a call, and the report one tap away.",
      },
      {
        media: 2,
        area: [.206, .332, .508, .232],
        close: [.206, .332, .249, .232],
        title: "What each client still needs",
        text: "Money to collect, keys to pick up, and the next visit show before the profile is opened.",
      },
      {
        media: 3,
        area: [.02, .235, .96, .375],
        title: "The invoice fills itself in",
        text: "Pick a booking on a phone and its dates, pets, and price drop into the invoice.",
      },
    ],
  },
} as const satisfies Record<string, Walkthrough>
