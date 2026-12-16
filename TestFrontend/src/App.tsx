import { Route,Routes,BrowserRouter } from 'react-router-dom'
import './App.css'
import {HomePage} from "./Pages/HomePage"
import {AuthPage} from "./Pages/Auth"
import {FinMod} from "./Services/FinMod/FinModPage/FinModMain"
function App() {

  return (
    <>
      <BrowserRouter>
        <Routes>
          <Route path='/' element={<HomePage/>}/>
          <Route path='/auth' element={<AuthPage/>}/>
          <Route path='/FinMod' element={<FinMod/>}/>
        </Routes>
      </BrowserRouter>
    </>
  )
}

export default App
