import Badge from "../models/Badge.model";
import fs from "fs";




/**
 * @return badge's img in base64
 */

export default async function getBadge(badge: Badge) {
    const badgeImg = fs.readFileSync(badge.url);
    const urls = badge.url.split(".");
    const imgType = urls.length<2 ? "png" : urls[0].slice(-1)[0];
    return badgeImg.toString().startsWith("data:image") ? badgeImg.toString() : `data:image/${imgType};base64, ${badgeImg.toString("base64")}`;
}
