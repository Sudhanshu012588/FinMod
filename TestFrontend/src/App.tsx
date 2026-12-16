import { Route,Routes,BrowserRouter } from 'react-router-dom'
import './App.css'
import {HomePage} from "./Pages/HomePage"
import {AuthPage} from "./Pages/Auth"
function App() {

  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path='/' element={<HomePage/>}/>
          <Route path='/auth' element={<AuthPage/>}/>
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App
