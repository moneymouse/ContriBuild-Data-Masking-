// import {createCanvas, loadImage} from "canvas";
// import fs from "fs";
//
//
// const width = 1128
// const height = 246
//
// const imageX = 46
// const imageY = 36
// const avaR = 170
//
// const canvas = createCanvas(width, height)
// const context = canvas.getContext('2d')
//
// context.fillStyle = '#093c8e'
// context.fillRect(0, 0, width, height)
//
// context.font = 'bold 10pt Menlo'
// context.textAlign = 'center'
// context.textBaseline = 'top'
// context.fillStyle = '#fff'
//
// const text = 'Hello, World!'
//
// const textWidth = context.measureText(text).width
// context.fillRect(600 - textWidth / 2 - 10, 170 - 5, textWidth + 20, 120)
// context.fillStyle = '#fff'
// context.fillText(text, 600, 170)
//
// context.fillStyle = '#fff'
// context.font = 'bold 30pt Menlo'
// context.fillText('flaviocopes.com', 600, 530)
// // context.drawImage()
// const buffer = canvas.toBuffer('image/png')
// fs.writeFileSync('./test.png', buffer)


// loadImage('./logo.png').then(image => {
//     context.drawImage(image, 340, 515, 70, 70)
//     const buffer = canvas.toBuffer('image/png')
//     fs.writeFileSync('./test.png', buffer)
// })
