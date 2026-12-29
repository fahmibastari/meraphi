// Named events for the analytics component. Without it (the default) nobody listens and nothing leaves the page.
export const track=(name,data={})=>document.dispatchEvent(new CustomEvent('meraphi:track',{detail:{name,data}}));
