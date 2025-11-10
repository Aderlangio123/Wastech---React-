import { useState, useEffect } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../../firebase/config';
import { FaEnvelope, FaLock, FaEye, FaEyeSlash } from 'react-icons/fa';
import { Link } from "react-router-dom";

function Login() {
  // ========== ESTADOS DO COMPONENTE ==========
  const [email, setEmail] = useState(''); // Estado para o email
  const [password, setPassword] = useState(''); // Estado para a senha
  const [rememberMe, setRememberMe] = useState(false); // Estado para "Lembrar-me"
  const [showPassword, setShowPassword] = useState(false); // Estado para mostrar/ocultar senha
  const [loading, setLoading] = useState(false); // Estado para loading do botão
  const [message, setMessage] = useState<{ text: string, isSuccess: boolean } | null>(null); // Estado para mensagens

  // ========== CONFIGURAÇÕES ==========
  // Mapeamento de códigos de erro do Firebase para mensagens em português
  const errorMessages: { [key: string]: string } = {
    "auth/invalid-email": "E-mail inválido",
    "auth/user-not-found": "E-mail não cadastrado",
    "auth/wrong-password": "Senha incorreta",
    "auth/too-many-requests": "Muitas tentativas. Tente novamente em alguns minutos.",
    "auth/invalid-login-credentials": "Credenciais inválidas. Verifique seu e-mail e senha.",
    "auth/user-data-not-found": "Conta incompleta. Por favor, cadastre-se novamente."
  };

  // ========== FUNÇÕES ==========
  
  /**
   * Função para mostrar mensagens de feedback
   * @param text - Texto da mensagem
   * @param isSuccess - Se é mensagem de sucesso (true) ou erro (false)
   */
  const showMessage = (text: string, isSuccess = false) => {
    setMessage({ text, isSuccess });
    // Remove a mensagem após 5 segundos
    setTimeout(() => setMessage(null), 5000);
  };

  /**
   * Função para alternar entre mostrar/ocultar senha
   */
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  /**
   * Função principal de login
   * @param e - Evento do formulário
   */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); // Previne o comportamento padrão do formulário
    
    // Validação básica dos campos
    if (!email || !password) {
      showMessage('Preencha todos os campos');
      return;
    }

    setLoading(true); // Ativa o estado de loading

    try {
      // 1. AUTENTICAÇÃO COM FIREBASE
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // 2. BUSCAR DADOS ADICIONAIS DO USUÁRIO NO FIRESTORE
      const userDoc = await getDoc(doc(db, 'usuarios', user.uid));
      
      // Verifica se os dados do usuário existem no Firestore
      if (!userDoc.exists()) {
        await auth.signOut(); // Desloga se não encontrar dados
        throw { code: "auth/user-data-not-found" };
      }
      
      // 3. SALVAR EMAIL NO LOCALSTORAGE SE "LEMBRAR-ME" ESTIVER MARCADO
      if (rememberMe) {
        localStorage.setItem('rememberedEmail', email);
      } else {
        localStorage.removeItem('rememberedEmail');
      }
      
      // 4. SALVAR DADOS DO USUÁRIO E MOSTRAR MENSAGEM DE SUCESSO
      localStorage.setItem('userData', JSON.stringify(userDoc.data()));
      showMessage('Login realizado com sucesso!', true);
      
      // 5. REDIRECIONAR PARA DASHBOARD APÓS 1.5 SEGUNDOS
      setTimeout(() => {
        window.location.href = '/dashboard'; // Você vai criar esta rota depois
      }, 1500);
      
    } catch (error: unknown) {
      console.error("Erro no login:", error);
      // Mostra mensagem de erro baseada no código do erro
      const errorCode = (error as { code?: string })?.code;
      const errorMessage = errorMessages[errorCode || ''] || "Erro ao fazer login. Tente novamente.";
      showMessage(errorMessage);
    } finally {
      setLoading(false); // Desativa o loading independente do resultado
    }
  };

  // ========== EFFECTS (COMPORTAMENTOS AO MONTAR O COMPONENTE) ==========
  
  useEffect(() => {
    // Verifica se há email salvo no localStorage para "Lembrar-me"
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
    
    // Verifica se veio de uma recuperação de senha
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('from') === 'reset') {
      showMessage('Senha redefinida com sucesso! Faça login com sua nova senha.', true);
    }
  }, []); // Array vazio = executa apenas uma vez ao montar o componente

  // ========== RENDERIZAÇÃO DO COMPONENTE ==========
  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-gray-200 flex items-center justify-center p-5">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl hover:shadow-3xl transition-all duration-300 hover:-translate-y-1 overflow-hidden">
        <div className="flex flex-col md:flex-row">
          
          {/* ========== LADO ESQUERDO - LOGO ========== */}
          <div className="flex-1 bg-linear-to-br from-green-400 to-green-900 flex items-center justify-center p-10 md:min-h-[550px]">
            <img 
              src="src\assets\images\logoWastechBranca.png" 
              alt="Logo Wastech" 
              className="max-w-full h-auto max-h-48 md:max-h-80 transition-transform duration-500 hover:scale-105"
            />
          </div>

          {/* ========== LADO DIREITO - FORMULÁRIO ========== */}
          <div className="flex-1 p-10 flex flex-col justify-center">
            
            {/* Container do formulário de login */}
            <div className="login-form">
              
              {/* ========== MENSAGENS DE FEEDBACK ========== */}
              {message && (
                <div className={`p-4 mb-6 rounded-lg ${
                  message.isSuccess 
                    ? 'bg-green-100 text-green-700 border border-green-300' 
                    : 'bg-red-100 text-red-700 border border-red-300'
                }`}>
                  {message.text}
                </div>
              )}

              {/* ========== CABEÇALHO ========== */}
              <div className="mb-8">
                <h1 className="text-2xl font-medium text-gray-800 mb-2">Bem-vindo de volta</h1>
                <p className="text-gray-500 font-light text-sm">Entre com sua conta para continuar</p>
              </div>

              {/* ========== FORMULÁRIO ========== */}
              <form onSubmit={handleLogin} className="space-y-6">
                
                {/* ========== CAMPO EMAIL ========== */}
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    E-mail
                  </label>
                  <div className="relative">
                    {/* Ícone do email */}
                    <FaEnvelope className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input 
                      type="email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-green-400 transition-all duration-300"
                      placeholder="seu.email@exemplo.com"
                      required
                      disabled={loading}
                    />
                  </div>
                </div>

                {/* ========== CAMPO SENHA ========== */}
                <div className="relative">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Senha
                  </label>
                  <div className="relative">
                    {/* Ícone do cadeado */}
                      <FaLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />                    <input 
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-green-400 transition-all duration-300"
                      placeholder="••••••••"
                      required
                      disabled={loading}
                    />
                    {/* Botão para mostrar/ocultar senha */}
                    <button 
                      type="button"
                      onClick={togglePasswordVisibility}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      disabled={loading}
                    >
                      {showPassword ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>

                {/* ========== OPÇÕES (LEMBRAR-ME E ESQUECI SENHA) ========== */}
                <div className="flex justify-between items-center text-sm">
                  {/* Checkbox Lembrar-me */}
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 text-green-500 rounded focus:ring-green-400"
                      disabled={loading}
                    />
                    <span className="text-gray-600">Lembrar-me</span>
                  </label>
                  
                  {/* Link Esqueci a senha */}

                  <label className="flex items-center space-x-2 ml-12">
                    <h1>Esqueceu a senha? <Link to='/recuperar-senha' className="text-green-700 hover:text-green-500 hover:underline transition-colors duration-300">
                    Recuperar
                  </Link></h1>
                    
                  </label>
                  
                  

                </div>

                {/* ========== BOTÃO ENTRAR ========== */}
                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full bg-linear-to-r from-green-400 to-green-700 text-white py-3 rounded-lg font-medium hover:shadow-lg transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {loading ? 'Entrando...' : 'Entrar'}
                </button>

                {/* ========== LINK PARA CADASTRO ========== */}
                <div className="text-center text-gray-500 text-sm mt-6">
                  Não tem uma conta?{" "}
                  <Link to='/Cadastro' className="text-green-500 font-medium hover:text-green-600 hover:underline transition-colors duration-300">
                    Cadastre-se
                  </Link> 
                    
                    
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;