async function testSaleAPI() {
  try {
    const res = await fetch("https://store.steampowered.com/api/featuredcategories");
    const data = await res.json();
    console.log("Specials count:", data.specials?.items?.length);
    if(data.specials?.items?.length > 0) {
      console.log("Sample special:", data.specials.items[0]);
    }
  } catch(e) { console.error(e); }
}
testSaleAPI();
