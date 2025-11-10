import { BrowserRouter, Route, Routes} from "react-router-dom";

import Login from './pages/Login/login';
import Cadastro from './pages/Cadastro/cadastro'
import RecuperarSenha from './pages/RecuperarSenha/recuperar-senha'

function RoutesApp() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Login/>}/>
                <Route path="cadastro" element={<Cadastro/>}/>
                <Route path="login" element={<Login/>}/>
                <Route path="recuperar-senha" element={<RecuperarSenha/>}/>
            </Routes>
        </BrowserRouter>
    )
}

export default RoutesApp;