import { useState } from 'react';
import { useFirebase } from '../../firebase/useFirebase';
import { createUserWithEmailAndPassword, sendEmailVerification } from 'firebase/auth';
import { setDoc, doc, serverTimestamp } from 'firebase/firestore';

function CadastroUser() {
  const { auth, db } = useFirebase();
  const [formData, setFormData] = useState({
    fullname: '',
    email: '',
    password: '',
    confirmPassword: '',
    location: '',
    terms: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [alert, setAlert] = useState({ message: '', type: '', show: false });
  const [loading, setLoading] = useState(false);

  // Mostrar mensagens
  const showMessage = (message: string, isSuccess = false) => {
    setAlert({ message, type: isSuccess ? 'success' : 'error', show: true });
    setTimeout(() => setAlert({ message: '', type: '', show: false }), 5000);
  };

  // Validações de credenciais
  const validateCredentials = (fullname: string, email: string, password: string, confirmPassword: string) => {
    
    if (!fullname || fullname.trim().length < 5) {
      return { isValid: false, message: 'Nome completo deve ter pelo menos 5 caracteres' };
    }
    
    if (fullname.length > 100) {
      return { isValid: false, message: 'Nome completo não pode exceder 100 caracteres' };
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { isValid: false, message: 'Por favor, insira um e-mail válido' };
    }
    
    if (email.length > 254) {
      return { isValid: false, message: 'E-mail não pode exceder 254 caracteres' };
    }
    
    if (password.length < 8) {
      return { isValid: false, message: 'A senha deve ter pelo menos 8 caracteres' };
    }
    
    if (password.length > 128) {
      return { isValid: false, message: 'Senha não pode exceder 128 caracteres' };
    }
    
    if (!/(?=.*[a-z])/.test(password)) {
      return { isValid: false, message: 'Senha deve conter pelo menos uma letra minúscula' };
    }
    
    if (!/(?=.*[A-Z])/.test(password)) {
      return { isValid: false, message: 'Senha deve conter pelo menos uma letra maiúscula' };
    }
    
    if (!/(?=.*\d)/.test(password)) {
      return { isValid: false, message: 'Senha deve conter pelo menos um número' };
    }
    
    if (password !== confirmPassword) {
      return { isValid: false, message: 'As senhas não coincidem' };
    }
    
    return { isValid: true, message: '' };
  };

  // Cadastro do usuário
  const registerUser = async (email: string, password: string, userData: { nome: string; email: string; localizacao: string }) => {
    try {
      // 1. Cria o usuário no Authentication
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // 2. Salva dados no Firestore
      await setDoc(doc(db, 'usuarios', user.uid), {
        ...userData,
        uid: user.uid,
        emailVerified: false,
        createdAt: serverTimestamp(),
        photoURL: ''
      });
      
      // 3. Envia email de verificação
      await sendEmailVerification(user);
      
      return user;
    } catch (error) {
      console.error("Erro no cadastro:", error);
      
      // Se falhou depois de criar o usuário no Auth, tenta limpar
      if (auth.currentUser) {
        try {
          await auth.currentUser.delete();
          console.log("Usuário removido do Auth devido ao erro");
        } catch (deleteError) {
          console.error("Erro ao remover usuário:", deleteError);
        }
      }
      
      throw error;
    }
  };

  // Handle input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const { email, password, confirmPassword, fullname, location, terms } = formData;

    // Validação dos termos
    if (!terms) {
      showMessage('Você deve aceitar os termos de uso');
      setLoading(false);
      return;
    }

    // Validação das credenciais
    const validation = validateCredentials(fullname, email, password, confirmPassword);
    if (!validation.isValid) {
      showMessage(validation.message);
      setLoading(false);
      return;
    }

    try {
      await registerUser(email, password, {
        nome: fullname,
        email: email,
        localizacao: location
      });

      showMessage('Cadastro realizado com sucesso! Verifique seu email para confirmação.', true);
      
      // Redireciona para login após 3 segundos
      setTimeout(() => {
        window.location.href = '/login';
      }, 3000);

    } catch (error: unknown) {
      console.error("Erro completo:", error);

      const errorMessages: { [key: string]: string } = {
        'auth/email-already-in-use': 'Este e-mail já está em uso',
        'auth/invalid-email': 'E-mail inválido',
        'auth/weak-password': 'Senha muito fraca. Use pelo menos 8 caracteres, incluindo letras maiúsculas, minúsculas e números',
        'permission-denied': 'Erro de permissão. Contate o suporte.'
      };

      const firebaseError = error as { code?: string };
      showMessage(errorMessages[firebaseError.code || ''] || 'Erro ao cadastrar usuário');
    } finally {
      setLoading(false);
    }
  };

  // Validação em tempo real
  const handleBlur = (field: string) => {
    const { fullname, password, location } = formData;

    switch (field) {
      case 'fullname':
        if (fullname && fullname.length < 5) {
          showMessage('Nome completo deve ter pelo menos 5 caracteres');
        }
        break;
      case 'password':
        if (password && password.length < 8) {
          showMessage('Senha deve ter pelo menos 8 caracteres');
        }
        break;
      case 'location':
        if (location && location.length < 3) {
          showMessage('Localização deve ter pelo menos 3 caracteres');
        }
        break;
      default:
        break;
    }
  };

  // Toggle password visibility
  const togglePasswordVisibility = (field: string) => {
    if (field === 'password') {
      setShowPassword(!showPassword);
    } else {
      setShowConfirmPassword(!showConfirmPassword);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 to-blue-100 flex justify-center items-center p-5">
      <div className="w-full max-w-6xl bg-white rounded-xl shadow-lg overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-1">
        <div className="flex flex-col lg:flex-row">
          {/* Container da Imagem */}
          <div className="flex justify-center items-center bg-linear-to-br from-green-400 to-green-900 p-4 lg:p-8 lg:flex-1 lg:min-h-[650px] relative">
            <div className="absolute inset-0 opacity-30 bg-[radial-linear(circle_at_1px_1px,rgba(255,255,255,0.15)_1px,transparent_0)] bg-size-[20px_20px]"></div>
            <img  
              src="src\assets\images\logoWastechBranca.png" 
              alt="Logo Wastech" 
              className="max-w-full h-auto max-h-48 lg:max-h-80 transition-transform duration-500 hover:scale-105 z-10"
            />
          </div>

          {/* Container do Formulário */}
          <div className="p-6 lg:p-15 lg:flex-1 flex flex-col justify-center">
            {/* Alert Message */}
            {alert.show && (
              <div className={`alert ${alert.type} mb-6 p-4 rounded-lg flex items-center ${
                alert.type === 'success' 
                  ? 'bg-green-50 text-green-700 border border-green-200' 
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}>
                <i className={`fas ${
                  alert.type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'
                } mr-3`}></i>
                {alert.message}
              </div>
            )}

            <div className="text-center mb-8">
              <h1 className="text-2xl lg:text-3xl font-medium text-green-900 mb-2">
                Crie sua conta
              </h1>
              <p className="text-gray-600 font-light text-sm lg:text-base">
                Junte-se à Wastech!
              </p>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
                {/* Nome Completo */}
                <div className="relative">
                  <label className="block text-gray-700 text-sm font-medium mb-2">
                    Nome Completo
                  </label>
                  <i className="fas fa-user absolute left-3 top-12 text-green-400 text-lg z-10"></i>
                  <input 
                    type="text" 
                    name="fullname"
                    value={formData.fullname}
                    onChange={handleInputChange}
                    onBlur={() => handleBlur('fullname')}
                    placeholder="Seu nome completo" 
                    required
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-300 rounded-lg text-base transition-all duration-300 focus:outline-none focus:border-green-400 focus:ring-3 focus:ring-green-100 focus:bg-white"
                  />
                </div>

                {/* E-mail */}
                <div className="relative">
                  <label className="block text-gray-700 text-sm font-medium mb-2">
                    E-mail
                  </label>
                  <i className="fas fa-envelope absolute left-3 top-12 text-green-400 text-lg z-10"></i>
                  <input 
                    type="email" 
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="seu.email@exemplo.com" 
                    required
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-300 rounded-lg text-base transition-all duration-300 focus:outline-none focus:border-green-400 focus:ring-3 focus:ring-green-100 focus:bg-white"
                  />
                </div>

                {/* Senha */}
                <div className="relative">
                  <label className="block text-gray-700 text-sm font-medium mb-2">
                    Senha
                  </label>
                  <i className="fas fa-lock absolute left-3 top-12 text-green-400 text-lg z-10"></i>
                  <input 
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    onBlur={() => handleBlur('password')}
                    placeholder="••••••••" 
                    required
                    className="w-full pl-12 pr-12 py-4 bg-gray-50 border border-gray-300 rounded-lg text-base transition-all duration-300 focus:outline-none focus:border-green-400 focus:ring-3 focus:ring-green-100 focus:bg-white"
                  />
                  <span 
                    className="absolute right-3 top-14 transform -translate-y-1/2 cursor-pointer"
                    onClick={() => togglePasswordVisibility('password')}
                  >
                    <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-gray-400`}></i>
                  </span>
                </div>

                {/* Confirmar Senha */}
                <div className="relative">
                  <label className="block text-gray-700 text-sm font-medium mb-2">
                    Confirmar Senha
                  </label>
                  <i className="fas fa-lock absolute left-3 top-12 text-green-400 text-lg z-10"></i>
                  <input 
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    placeholder="••••••••" 
                    required
                    className="w-full pl-12 pr-12 py-4 bg-gray-50 border border-gray-300 rounded-lg text-base transition-all duration-300 focus:outline-none focus:border-green-400 focus:ring-3 focus:ring-green-100 focus:bg-white"
                  />
                  <span 
                    className="absolute right-3 top-14 transform -translate-y-1/2 cursor-pointer"
                    onClick={() => togglePasswordVisibility('confirmPassword')}
                  >
                    <i className={`fas ${showConfirmPassword ? 'fa-eye-slash' : 'fa-eye'} text-gray-400`}></i>
                  </span>
                </div>

                {/* Localização */}
                <div className="relative lg:col-span-2">
                  <label className="block text-gray-700 text-sm font-medium mb-2">
                    Localização
                  </label>
                  <i className="fas fa-map-marker-alt absolute left-3 top-12 text-green-400 text-lg z-10"></i>
                  <input 
                    type="text" 
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    onBlur={() => handleBlur('location')}
                    placeholder="Cidade, Estado" 
                    required
                    className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-300 rounded-lg text-base transition-all duration-300 focus:outline-none focus:border-green-400 focus:ring-3 focus:ring-green-100 focus:bg-white"
                  />
                </div>
              </div>

              {/* Termos e Condições */}
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 text-sm">
                <div className="flex items-center">
                  <input 
                    type="checkbox" 
                    name="terms"
                    checked={formData.terms}
                    onChange={handleInputChange}
                    required
                    className="mr-2 text-green-400 focus:ring-green-300 rounded"
                  />
                  <label className="text-gray-700">
                    Concordo com os{" "}
                    <a className="text-green-900 cursor-pointer hover:text-green-400 hover:underline transition-colors duration-300">
                      Termos de Uso
                    </a>{" "}
                    e{" "}
                    <a className="text-green-900 cursor-pointer hover:text-green-400 hover:underline transition-colors duration-300">
                      Política de Privacidade
                    </a>
                  </label>
                </div>
              </div>

              {/* Botão de Cadastro */}
              <button 
                type="submit" 
                disabled={loading}
                className={`w-full bg-linear-to-r from-green-400 to-green-900 text-white py-4 rounded-lg font-medium text-base transition-all duration-300 ${
                  loading 
                    ? 'opacity-50 cursor-not-allowed' 
                    : 'hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 shadow-md'
                }`}
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Cadastrando...
                  </div>
                ) : (
                  'Criar Conta'
                )}
              </button>

              {/* Link para Login */}
              <div className="text-center mt-6 text-gray-600 text-sm">
                Já tem uma conta?{" "}
                <a href="/login" className="text-green-400 font-medium hover:text-green-900 hover:underline transition-colors duration-300">
                  Faça login
                </a>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CadastroUser;