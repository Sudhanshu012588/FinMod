import {Navbar} from "../components/Navbar"
export const HomePage=()=>{
    return(
        <>
            <Navbar/>
            <div className="flex flex-col justify-center items-center">
                <h1>Welcome to CipherLabs</h1>
            </div>
        </>
    )
}