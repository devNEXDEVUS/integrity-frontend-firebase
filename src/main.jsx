import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { readAppConfig } from './config/env.js'
import { createContainer } from './di/container.js'
import { App } from './presentation/App.jsx'
import { ConfigErrorScreen } from './presentation/ConfigErrorScreen.jsx'

/** Entry point: read config -> build the container (composition root) -> render. */
const root = createRoot(document.getElementById('root'))
try {
  const container = createContainer(readAppConfig())
  root.render(
    <StrictMode>
      <App container={container} />
    </StrictMode>,
  )
} catch (e) {
  root.render(<ConfigErrorScreen message={e.message} />)
}
