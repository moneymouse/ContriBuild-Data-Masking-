import fs from "fs";

export const downloadFileName = "users.csv"

export function conductCSVContent(titles: string[], contents: object[]): string{
    let data: string =  ""
    for (const title of titles) {
        data += title + ","
    }
    data += "\n"
    for (const content of contents) {
        for (const property of titles) {
            const value = eval("content."+property) as string
            data += value + ","
        }
        data += "\n"
    }
    return data;
}
