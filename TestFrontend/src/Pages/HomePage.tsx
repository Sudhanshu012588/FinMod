import { useNavigate } from "react-router-dom"
import {Navbar} from "../components/Navbar"
import { useAuth } from '../hooks/useAuth';

export const HomePage=()=>{
    const navigator = useNavigate()
    const { user} = useAuth();
    const GotoFinMod = ()=>{
        if(user){
            navigator('/FinMod')
        }
        else{
            navigator('/auth')
        }
    }
    return(
        <>
            <Navbar/>
            <div className="flex flex-col justify-center items-center">
                <h1>Welcome to CipherLabs</h1>
                <button 
                    onClick={()=>{GotoFinMod()}}
                    className="bg-blue-900 m-5 p-5 rounded-2xl text-white hover:bg-blue-500 hover:border-b-8">
                    Welcome to FinMod
                </button>
            </div>
        </>
    )
}