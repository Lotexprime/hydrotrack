import React from 'react';
import { LucideIcon } from 'lucide-react'

interface Props {
  icon: LucideIcon;
  data: string;
  subData: string;
};

const DataCard = ({ icon: Icon, data, subData }: Props) => {
  return (
    <div className='border-[4px] border-[#dcdcdc] w-full md:w-1/3 h-[170px] px-8 py-4 flex flex-col gap-3 justify-center items-center rounded-2xl'>
      <Icon size={32} className="text-[#5e5e5e]" />
      <h2 className='text-[#5e5e5e] font-bold text-3xl'>{data}</h2>
      <h3 className='text-[#5e5e5e] font-medium text-xl'>{subData}</h3>
    </div>
  );
};

export default DataCard;