import type { CaseFile } from './cases.ts';

type Chapter = { lines: [string, string]; text: string };
// Frações da rolagem da cena. Os intervalos deixam a câmera respirar entre as frases.
type Cue = { start: number; end: number; lead: string; accent: string };
type Story = {
  label: string;
  intro: string;
  marquee: string[];
  alt: string;
  chapters: [Chapter, Chapter, Chapter, Chapter];
  film: Cue[];
  dive: Cue[];
};

export const stories = {
  criptenv: {
    label: 'Open source / MIT',
    intro: 'A CLI for sharing secrets across teams without giving the server the keys.',
    marquee: ['init', 'login', 'set', 'pull', 'run'],
    alt: 'CriptEnv on desktop and mobile beside the 3D model',
    chapters: [
      {
        lines: ['Secrets', 'everywhere.'],
        text: 'API keys end up in chats, hosting dashboards and .env files across several machines. I built CriptEnv to manage them in one place while keeping the decryption key on each device.',
      },
      {
        lines: ['Encrypt', 'locally.'],
        text: 'CriptEnv derives a key from your password on your device with PBKDF2-SHA256. It encrypts each value with AES-256-GCM before uploading it. The server stores ciphertext. Even syncs to Vercel, Render and Cloudflare Workers run on your device.',
      },
      {
        lines: ['One branch,', 'one setup.'],
        text: 'Running several coding agents in parallel meant giving each Git worktree its own environment. A child environment inherits the shared values and stores only its overrides. It can expire when the work is done.',
      },
      {
        lines: ['Ship with', 'one command.'],
        text: 'I now start my containers with criptenv run. It loads secrets directly into the process without writing a .env file to disk. The CLI ships on PyPI and as a container image.',
      },
    ],
    film: [
      { start: 0.025, end: 0.325, lead: 'Your keys.', accent: 'Your device.' },
      { start: 0.345, end: 0.625, lead: 'Encrypt', accent: 'before sync.' },
      { start: 0.645, end: 0.955, lead: 'Server stores', accent: 'ciphertext.' },
    ],
    dive: [
      { start: 0.035, end: 0.375, lead: 'One team.', accent: 'Many branches.' },
      { start: 0.405, end: 0.795, lead: 'One environment', accent: 'per worktree.' },
    ],
  },
  ateliesys: {
    label: 'Studio software',
    intro: 'A booking calendar for beauty studios that take appointments on WhatsApp.',
    marquee: ['choose', 'book', 'confirm', 'pay'],
    alt: 'AtelieSys on a monitor and phone beside a leather planner and a brass service bell.',
    chapters: [
      {
        lines: ['A link for', 'each studio.'],
        text: 'I started with nail designers. Two days later I opened the calendar to hair, lash and brow studios. Each one gets a booking page at its own address, with its own services and available times.',
      },
      {
        lines: ['Who takes', 'the chat?'],
        text: 'The assistant transcribes voice notes, checks the calendar and books a slot. The instant the owner replies on WhatsApp, the assistant pauses. I wanted clients to hear one voice at a time.',
      },
      {
        lines: ['Hold the', 'slot.'],
        text: 'A client can pay a deposit by Pix. I used direct charges through Stripe Connect so the payment goes straight to the studio. AtelieSys keeps track of the appointment.',
      },
      {
        lines: ['Behind the', 'front desk.'],
        text: 'A full calendar raises other questions. Who earns a commission? Who rents a chair? I added team roles, a cash register and stock tracking. A test now checks the booking journey every fifteen minutes.',
      },
    ],
    film: [
      { start: 0.04, end: 0.315, lead: 'Open the', accent: 'calendar.' },
      { start: 0.345, end: 0.595, lead: 'Pick a time', accent: 'on your phone.' },
      { start: 0.63, end: 0.925, lead: 'Confirm on', accent: 'WhatsApp.' },
    ],
    dive: [
      { start: 0.04, end: 0.36, lead: 'One booking', accent: 'link.' },
      { start: 0.395, end: 0.75, lead: 'A deposit', accent: 'by Pix.' },
    ],
  },
  'ana-julia-nail-design': {
    label: 'Nail design / Website',
    intro: 'A portrait of Ana Julia’s craft, from the first layer of gel to the final shine.',
    marquee: ['shape', 'color', 'cure', 'shine'],
    alt: 'Gel nails take shape on a cream tray, gain color, cure under an LED lamp and receive tiny decorations.',
    chapters: [
      {
        lines: ['Her work.', 'Her words.'],
        text: 'I built the gallery from sixteen photos and twelve captions Ana Julia had shared herself. Her booking page supplied the service names and durations. Visitors can go straight from a design they like to her calendar.',
      },
      {
        lines: ['Start with', 'an oval.'],
        text: 'The oval in her logo became a double frame around the photos. I repeated its curve in the arches and redrew her initials so the fine strokes would survive at the size of a browser icon.',
      },
      {
        lines: ['Layer by', 'layer.'],
        text: 'I brought a lamp, a polish bottle and a gel jar from Meshy into Blender. Matching the tray’s background to the page let the tools appear directly on the cream surface as you scroll.',
      },
      {
        lines: ['A quieter', 'ritual.'],
        text: 'For visitors who prefer less motion, I told the same story in four stills on Ana Julia’s site. They can swipe through the gallery at their own pace and book from the same page.',
      },
    ],
    film: [
      { start: 0.015, end: 0.235, lead: 'Shape', accent: 'the gel.' },
      { start: 0.25, end: 0.48, lead: 'Thin coats', accent: 'of color.' },
      { start: 0.505, end: 0.735, lead: 'Cure under', accent: 'the lamp.' },
      { start: 0.76, end: 0.98, lead: 'A bow.', accent: 'A flower.' },
    ],
    dive: [
      { start: 0.025, end: 0.39, lead: 'Deep wine.', accent: 'Soft cream.' },
      { start: 0.43, end: 0.78, lead: 'Her signature', accent: 'in every arc.' },
    ],
  },
  'lene-studio-beauty': {
    label: 'Hair salon / Website',
    intro: 'A salon gallery that puts a WhatsApp booking within reach of every haircut.',
    marquee: ['browse', 'compare', 'chat', 'visit'],
    alt: 'A hair dryer and scissors flank the salon gallery on a phone and a monitor.',
    chapters: [
      {
        lines: ['Before', 'and after.'],
        text: 'A finished cut tells half the story. I put two photos under a slider so visitors can drag across the same head of hair and see what changed. The gallery shows more work from the salon.',
      },
      {
        lines: ['Time in', 'the chair.'],
        text: 'I paired each service with its duration. Someone planning a visit can choose a treatment, check the opening hours and find the route to the salon in Presidente Prudente.',
      },
      {
        lines: ['One tap', 'to chat.'],
        text: 'The salon already handled appointments on WhatsApp. I put the chat link beside the opening headline and kept a floating button in reach as visitors moved through the photos.',
      },
      {
        lines: ['Ready for', 'a preview.'],
        text: 'The site is static. I added motion once the content was in place, then set up a preview for every change. Browser tests check the journey through the page before a new version goes live.',
      },
    ],
    film: [
      { start: 0.025, end: 0.32, lead: 'Choose', accent: 'a service.' },
      { start: 0.36, end: 0.64, lead: 'Compare', accent: 'the results.' },
      { start: 0.67, end: 0.96, lead: 'Plan', accent: 'your visit.' },
    ],
    dive: [
      { start: 0.055, end: 0.38, lead: 'Found a look', accent: 'you like?' },
      { start: 0.41, end: 0.76, lead: 'Ask Lene', accent: 'on WhatsApp.' },
    ],
  },
  atrio: {
    label: 'Real estate / Product site',
    intro: 'A guided tour of how Sofia turns a WhatsApp inquiry into a property viewing.',
    marquee: ['message', 'match', 'visit', 'keys'],
    alt: 'Chat bubbles give way to a floor plan, a calendar and a set of keys beside a model home.',
    chapters: [
      {
        lines: ['A place', 'of its own.'],
        text: 'Sofia, an AI assistant for real estate agencies, first appeared in a section of the Nexa site. I gave the product a name and a home of its own, then redirected the old privacy and data deletion links.',
      },
      {
        lines: ['Paper and', 'graphite.'],
        text: 'I treated the page like an architect’s desk. Paper and graphite set the scene. Emerald marks the dates on the calendar, and brass catches the light on the keys.',
      },
      {
        lines: ['From chat', 'to viewing.'],
        text: 'Sofia asks what the buyer needs, schedules a visit and sends the broker a summary. I staged each step in Blender so scrolling moves the conversation from a phone to a model home.',
      },
      {
        lines: ['A lighter', 'tour.'],
        text: 'I rendered separate sequences for wide and tall screens. On less powerful phones the opening scene uses a video. Visitors who prefer less motion see a still and can read the steps at their own pace.',
      },
    ],
    film: [
      { start: 0.02, end: 0.235, lead: 'A buyer', accent: 'gets in touch.' },
      { start: 0.255, end: 0.49, lead: 'Sofia checks', accent: 'their needs.' },
      { start: 0.51, end: 0.735, lead: 'A viewing', accent: 'is booked.' },
      { start: 0.765, end: 0.975, lead: 'The broker', accent: 'takes over.' },
    ],
    dive: [
      { start: 0.03, end: 0.345, lead: 'A floor plan', accent: 'on paper.' },
      { start: 0.385, end: 0.77, lead: 'A date', accent: 'in emerald.' },
    ],
  },
  autogiro: {
    label: 'Dealer software',
    intro: 'A mobile storefront for small dealers to list cars and follow up with buyers.',
    marquee: ['photos', 'price', 'list', 'sell'],
    alt: 'A silver car rotates beside AutoGiro’s mobile listing page and a car key.',
    chapters: [
      {
        lines: ['From the', 'car lot.'],
        text: 'A dealer can stand beside a car, take photos and enter the price on a phone. Publishing adds the car to the store and gives the seller a link to send to a buyer.',
      },
      {
        lines: ['Bigger', 'buttons.'],
        text: 'My first landing page put a 3D showroom up front. I cut about 28 MB of assets, made the text larger and gave the free trial button a 56-pixel touch target. It appears three times down the page.',
      },
      {
        lines: ['Five', 'minutes.'],
        text: 'Buyers can ask a question on WhatsApp or request financing. With their consent, the dealer can open a private link to the driver’s license. The link expires after five minutes.',
      },
      {
        lines: ['Who sold', 'the car?'],
        text: 'I gave each seller a list of cars and leads. Managers review changes. When someone marks a car as sold, AutoGiro records the seller and counts the sale toward that month’s commissions.',
      },
    ],
    film: [
      { start: 0.035, end: 0.3, lead: 'Photograph', accent: 'the car.' },
      { start: 0.335, end: 0.625, lead: 'Share', accent: 'the listing.' },
      { start: 0.66, end: 0.945, lead: 'Hand over', accent: 'the keys.' },
    ],
    dive: [
      { start: 0.045, end: 0.35, lead: 'One link', accent: 'per car.' },
      { start: 0.375, end: 0.74, lead: 'One page', accent: 'for the lot.' },
    ],
  },
  nexa: {
    label: 'Company website',
    intro: 'A bilingual site for the software company my brother and I run together.',
    marquee: ['talk', 'plan', 'build', 'support'],
    alt: 'Connected blue nodes and a robotic arm frame the Nexa website on desktop and mobile.',
    chapters: [
      {
        lines: ['Two people.', 'One site.'],
        text: 'My brother handles sales and I write the code. Our site had to show how we work together, from the first conversation and written proposal to delivery and monthly support.',
      },
      {
        lines: ['Follow', 'the wire.'],
        text: 'I borrowed the layout of an automation editor. Each section is a node. A wire grows as you scroll, connecting a client’s problem to a system we built. With JavaScript off, the whole path is still there.',
      },
      {
        lines: ['Back to', 'blue.'],
        text: 'My first palette used lime, which clashed with our logo. I went back to cyan and blue, redrew the mark as a vector and modeled it in Blender. Two transparent clips bring it to life in about 500 KB.',
      },
      {
        lines: ['In both', 'languages.'],
        text: 'Portuguese and English each have their own page layout and language tag. I gave both sets of copy the same TypeScript structure so a missing translation stops the build.',
      },
    ],
    film: [
      { start: 0.04, end: 0.315, lead: 'Connect', accent: 'the dots.' },
      { start: 0.35, end: 0.61, lead: 'Show each', accent: 'preview.' },
      { start: 0.64, end: 0.95, lead: 'Put the system', accent: 'to work.' },
    ],
    dive: [
      { start: 0.025, end: 0.365, lead: 'Start with', accent: 'a problem.' },
      { start: 0.4, end: 0.8, lead: 'Follow', accent: 'the wire.' },
    ],
  },
  range77: {
    label: 'AI coach / Prototype',
    intro: 'A VALORANT coaching prototype that calculates match stats before the AI sees them.',
    marquee: ['match', 'metrics', 'rating', 'coach'],
    alt: 'A gaming headset and mouse sit beside the RANGE77 match report on desktop and mobile.',
    chapters: [
      {
        lines: ['Start with', 'a match.'],
        text: 'I built the demo with simulated matches in Riot’s VAL-MATCH-V1 format. Live data needs a production API key. The prototype also simulates sign-in so I can test the player consent flow.',
      },
      {
        lines: ['Do the', 'math first.'],
        text: 'Sending a whole match to a language model takes a lot of tokens and leaves room for arithmetic mistakes. I put every calculation in a tested analytics layer. A missing value appears as a dash.',
      },
      {
        lines: ['Find the', 'range.'],
        text: 'Each metric gets a rating from critical to excellent. I send the coach the exact number, its rating and a written prompt about what the player could practice.',
      },
      {
        lines: ['Read the', 'report.'],
        text: 'The demo profile puts recent matches beside a coaching report. Players can check the diagnosis against their kill/death ratio, headshot rate and average combat score.',
      },
    ],
    film: [
      { start: 0.03, end: 0.3, lead: 'Simulated', accent: 'match data.' },
      { start: 0.335, end: 0.62, lead: 'Calculate', accent: 'the stats.' },
      { start: 0.655, end: 0.96, lead: 'Rate each', accent: 'metric.' },
    ],
    dive: [
      { start: 0.04, end: 0.37, lead: 'Check', accent: 'the numbers.' },
      { start: 0.41, end: 0.79, lead: 'Choose what', accent: 'to practice.' },
    ],
  },
  gseven: {
    label: '3D product configurator',
    intro: 'A landing page where you take a game controller apart and rebuild it in your own colors.',
    marquee: ['scroll', 'take apart', 'paint', 'share'],
    alt: 'The Phoenix controller on a pedestal beside the GSeven site on a monitor and a phone. A second controller shows its rear paddles.',
    chapters: [
      {
        lines: ['Start with', 'the object.'],
        text: 'The Phoenix is GSeven’s first controller, so I made the controller the interface. One 3D model stays on screen through sixteen scenes. Scrolling moves the camera, the light and the parts.',
      },
      {
        lines: ['Model every', 'part.'],
        text: 'I generated the model in Python as 55 separate parts, so the triggers, sticks and paddles move on their own. A test checks that the triggers, bumpers and paddles never hit the shell. The whole file is 2.8 MB.',
      },
      {
        lines: ['Make it', 'yours.'],
        text: 'The configurator has 24 points to change, with eleven finishes, two light zones and an engraved name. The whole design fits in a link, so sharing it needs no account and no server.',
      },
      {
        lines: ['Show only', 'what’s true.'],
        text: 'The spec sheet lists only confirmed data. What is still open stays off the page. Without WebGL or JavaScript, images take over and the page still works.',
      },
    ],
    film: [
      { start: 0.02, end: 0.2, lead: 'One controller.', accent: 'Your colors.' },
      { start: 0.23, end: 0.47, lead: 'Fifty-five parts.', accent: 'One model.' },
      { start: 0.55, end: 0.79, lead: 'Four paddles', accent: 'on the back.' },
    ],
    dive: [
      { start: 0.035, end: 0.375, lead: 'Scroll to', accent: 'take it apart.' },
      { start: 0.405, end: 0.795, lead: 'Then paint', accent: 'every part.' },
    ],
  },
} satisfies Record<CaseFile['slug'], Story>;
