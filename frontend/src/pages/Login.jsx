import { useState, useContext, useEffect } from "react";
import { ShopContext } from "../context/ShopContext";
import axios from "axios";
import { toast } from "react-toastify";

const Login = () => {

  console.log('admin url:', import.meta.env.VITE_ADMIN_URL)
  
  const [currentState, setCurrentState] = useState('Log In');
  const { token, setToken, navigate, backendUrl } = useContext(ShopContext);

  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')

  const onSubmitHandler = async (event) => {
    event.preventDefault();

    try {
      if (currentState === 'Sign Up') {
        const response = await axios.post(backendUrl + '/api/user/register', { name, email, password })
        if (response.data.success) {
          setToken(response.data.token)
          localStorage.setItem('token', response.data.token)
        } else {
          toast.error(response.data.message)
        }
      } else {
        const response = await axios.post(backendUrl + '/api/user/login', { email, password })
        if (response.data.success) {
          setToken(response.data.token)
          localStorage.setItem('token', response.data.token)
        } else {
          toast.error(response.data.message)
        }
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    }
  }

  useEffect(() => {
    if (token) {
      navigate('/')
    }
  }, [token, navigate])

  return (
    <form onSubmit={onSubmitHandler} className='flex flex-col items-center w-[90%] sm:max-w-96 m-auto mt-14 gap-4 text-gray-800'>
      <div className='inline-flex items-center gap-2 mb-2 mt-10'>
        <p className='prata-regular text-3xl'>{currentState}</p>
        <hr className='border-none h-[1.5px] w-8 bg-gray-800' />
      </div>

      {currentState === 'Log In' ? '' : (
        <input
          onChange={(e) => setName(e.target.value)}
          value={name}
          type="text"
          className='w-full px-3 py-2 border border-gray-800'
          placeholder="Name"
          required
        />
      )}

      <input
        onChange={(e) => setEmail(e.target.value)}
        value={email}
        type="email"
        className='w-full px-3 py-2 border border-gray-800'
        placeholder="Email"
        required
      />

      <input
        onChange={(e) => setPassword(e.target.value)}
        value={password}
        type="password"
        minLength={currentState === 'Sign Up' ? 8 : undefined}
        className='w-full px-3 py-2 border border-gray-800'
        placeholder="Password"
        required
      />

      <div className='w-full flex justify-between text-sm mt-[-8px]'>
        <p className='cursor-pointer'>Forgot your password?</p>
        {
          currentState === 'Log In'
            ? <p onClick={() => setCurrentState('Sign Up')} className='cursor-pointer'>Create Account</p>
            : <p onClick={() => setCurrentState('Log In')} className='cursor-pointer'>Log In Here</p>
        }
      </div>

      <button className='bg-black text-white font-light px-8 py-2 mt-4 cursor-pointer'>
        {currentState === 'Log In' ? 'Log In' : 'Sign Up'}
      </button>

      <div className='flex items-center gap-3 w-full mt-2'>
        <hr className='flex-1 border-gray-300' />
        <p className='text-xs text-gray-400'>OR</p>
        <hr className='flex-1 border-gray-300' />
      </div>

      <a
        href={import.meta.env.VITE_ADMIN_URL}
        className='w-full text-center border border-gray-800 text-gray-800 text-sm px-8 py-2 transition-colors duration-200 hover:bg-black hover:text-white cursor-pointer'
      >
        Admin Log In
      </a>
    </form>
  )
}

export default Login