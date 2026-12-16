require('dotenv').config()

const app = require('./src/app')
const cors=require('cors')
app.use(cors())
const connectDatabase = require('./src/config/db')

const port = process.env.PORT || 5000

async function startServer() {
  await connectDatabase()
  app.listen(port, () => {
    console.log(`FinTrack API listening on port ${port}`)
  })
}

startServer().catch((error) => {
  console.error('Failed to start FinTrack API:', error.message)
  process.exit(1)
})
