



import { useEffect, useState } from 'react'
import { ethers } from 'ethers'

// Components
import Navigation from './components/Navigation'
import Sort from './components/Sort'
import Card from './components/Card'
import SeatChart from './components/SeatChart'

// ABIs
import TokenMaster from './abis/TokenMaster.json'

// Config
import config from './config.json'

function App() {
  const [provider, setProvider] = useState(null)
  const [accounts, setAccounts] = useState([])   // ✅ store all accounts
  const [account, setAccount] = useState(null)   // ✅ currently selected account

  const [tokenMaster, setTokenMaster] = useState(null)
  const [occasions, setOccasions] = useState([])
  
  const [occasion, setOccasion] = useState({})
  const [toggle, setToggle] = useState(false)

  const loadBlockchainData = async () => {
    if (typeof window !== "undefined" && typeof window.ethereum !== "undefined") {
      try {
        // Request accounts
        const accs = await window.ethereum.request({ method: "eth_requestAccounts" })
        const checksummed = accs.map(a => ethers.utils.getAddress(a))
        setAccounts(checksummed)
        setAccount(checksummed[0])

        // Setup provider
        const provider = new ethers.providers.Web3Provider(window.ethereum)
        setProvider(provider)

        // Get network + contract
        const network = await provider.getNetwork()
        console.log('Connected to network:', network.chainId) // Debug log
        console.log('Network chain ID:', network.chainId)
        console.log('Config keys:', Object.keys(config))
        
        // Check if contract exists on this network
        if (!config[network.chainId] || !config[network.chainId].TokenMaster) {
          console.error(`TokenMaster contract not found for network ${network.chainId}`)
          console.log('Available networks in config:', Object.keys(config))
          alert(`Contract not deployed on network ${network.chainId}. Please switch to a supported network.`)
          return
        }

        const contractAddress = config[network.chainId].TokenMaster.address
        console.log('Contract address:', contractAddress)
        
        // Check if contract exists at the address
        const contractCode = await provider.getCode(contractAddress)
        if (contractCode === "0x") {
          console.error("No contract found at address:", contractAddress)
          alert("Contract not found at the specified address. Please check your configuration.")
          return
        }

        // Create contract instance with correct ABI
        const tokenMaster = new ethers.Contract(
          contractAddress,
          TokenMaster.abi || TokenMaster, // Handle both formats
          provider
        )

        console.log('Contract instance created:', tokenMaster)
        setTokenMaster(tokenMaster)

        // Test contract connection first
        try {
          const totalOccasions = await tokenMaster.totalOccasions()
          console.log('Total occasions:', totalOccasions.toString())
          
          let totalOccasionsNum = parseInt(totalOccasions.toString()) // Fix: use let instead of const reassignment
          
          // Load occasions
          const occasions = []
          for (let i = 1; i <= totalOccasionsNum; i++) {
            const occasion = await tokenMaster.getOccasion(i) // Fix: pass the id parameter
            occasions.push(occasion)
          }
          setOccasions(occasions)
          console.log('Loaded occasions:', occasions)
          
        } catch (contractError) {
          console.error("Contract call failed:", contractError)
          alert("Failed to load data from contract. Please check if the contract is properly deployed.")
          return
        }

        // Watch account changes
        window.ethereum.on("accountsChanged", (accs) => {
          const checksummed = accs.map(a => ethers.utils.getAddress(a))
          setAccounts(checksummed)
          setAccount(checksummed[0] || null)
        })

      } catch (error) {
        console.error("Error loading blockchain data:", error)
        alert("Failed to connect to blockchain. Please check your wallet connection.")
      }
    } else {
      alert("MetaMask not detected. Please install it to use this dApp.")
    }
  }

  useEffect(() => {
    loadBlockchainData()
  }, [])

  return (
    <div>
      <header>
        <Navigation account={account} setAccount={setAccount} accounts={accounts} />
        <h2 className="header__title"><strong>Event</strong> Tickets</h2>
      </header>

      <Sort />

      <div className='cards'>
        {occasions.map((occasion, index) => (
          <Card
            occasion={occasion}
            id={index + 1}
            tokenMaster={tokenMaster}
            provider={provider}
            account={account}
            toggle={toggle}
            setToggle={setToggle}
            setOccasion={setOccasion}
            key={index}
          />
        ))}
      </div>

      {toggle && (
        <SeatChart
          occasion={occasion}
          tokenMaster={tokenMaster}
          provider={provider}
          setToggle={setToggle}
        />
      )}
    </div>
  )
}

export default App