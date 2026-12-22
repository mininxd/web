import gsap from "gsap";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { getClientIp } from "./api";

gsap.registerPlugin(ScrambleTextPlugin);

(async () => {
  await getClientIp().catch(() => null);
  gsap.to("#title_header", {
    duration: 1,
    scrambleText: "MININXD DNS",
  });
})();
