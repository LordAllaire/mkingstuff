// Sample products, only used when the admin database is unreachable
// (e.g. opening index.html straight from disk). Real products live in the admin panel.
const STORE_NAME = "mkingstuff";
const SAMPLE_PRODUCTS = [
  {id:"gtx-1070-founders", title:"NVIDIA GTX 1070 8GB (Used)", type:"Graphics Card", price:119, compare:149, desc:"Tested and working GTX 1070 with 8GB GDDR5. Great for 1080p gaming. Includes 30-day warranty."},
  {id:"gtx-1070ti-asus",   title:"ASUS GTX 1070 Ti 8GB (Used)", type:"Graphics Card", price:139, desc:"Dual-fan ASUS GTX 1070 Ti. Cleaned, repasted, and stress-tested."},
  {id:"gtx-1080-evga",     title:"EVGA GTX 1080 FTW 8GB (Used)", type:"Graphics Card", price:169, compare:199, desc:"Higher-clocked FTW cooler. Excellent for 1440p."},
  {id:"gtx-1060-6gb",      title:"GTX 1060 6GB (Used)", type:"Graphics Card", price:79, desc:"Budget-friendly 1080p card. Low power draw."},
  {id:"psu-650-gold",      title:"650W 80+ Gold Modular PSU (Used)", type:"Power Supply", price:59, desc:"Fully modular 650W Gold-rated unit with all cables."},
  {id:"psu-750-corsair",   title:"Corsair 750W 80+ Gold PSU (Used)", type:"Power Supply", price:79, compare:95, desc:"Reliable semi-modular 750W. Tested under load."},
  {id:"psu-550-bronze",    title:"550W 80+ Bronze PSU (Used)", type:"Power Supply", price:39, desc:"Entry-level PSU for budget builds."},
  {id:"psu-850-plat",      title:"850W 80+ Platinum PSU (Used)", type:"Power Supply", price:109, soldOut:true, desc:"High-efficiency 850W unit. Currently sold out."}
];

// Generates a placeholder illustration (replace by setting p.image)
function placeholder(p){
  const gpu = p.type==="Graphics Card";
  const art = gpu
   ? `<rect x="40" y="120" width="320" height="110" rx="8" fill="#12304a" stroke="#00bfea" stroke-width="3"/><circle cx="130" cy="175" r="38" fill="#0b1b2b" stroke="#00bfea" stroke-width="3"/><circle cx="270" cy="175" r="38" fill="#0b1b2b" stroke="#00bfea" stroke-width="3"/><g stroke="#00bfea" stroke-width="3"><path d="M130 140v70M95 175h70M270 140v70M235 175h70"/></g><rect x="60" y="230" width="200" height="14" fill="#c7d3de"/>`
   : `<rect x="80" y="100" width="240" height="160" rx="8" fill="#12304a" stroke="#00bfea" stroke-width="3"/><circle cx="200" cy="180" r="48" fill="#0b1b2b" stroke="#00bfea" stroke-width="3"/><g stroke="#00bfea" stroke-width="3"><path d="M200 135v90M155 180h90"/></g><rect x="120" y="260" width="160" height="12" fill="#c7d3de"/>`;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#eef3f8"/>${art}</svg>`;
  return "data:image/svg+xml;utf8,"+encodeURIComponent(svg);
}

